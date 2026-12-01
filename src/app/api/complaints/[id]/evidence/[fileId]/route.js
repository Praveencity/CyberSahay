import { db } from "@/lib/db";
import { getComplaint } from "@/lib/complaints/operations";
import { listEvidence, reviseEvidenceDraft } from "@/lib/complaints/evidence";
import { current } from "@/lib/auth";

// GET & DELETE /api/complaints/[id]/evidence/[fileId] — Downloads or removes a single attached file.
export async function GET(_request, { params }) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  const { id: complaintId, fileId } = await params;
  const file = await db.evidenceFile.findFirst({
    where: { id: fileId, complaintId, complaint: { userId: user.id } },
    select: { name: true, mediaType: true, bytes: true, size: true },
  });
  if (!file) {
    return Response.json(
      { error: "Evidence file not found." },
      { status: 404 },
    );
  }

  const filename = encodeURIComponent(file.name);

  return new Response(file.bytes, {
    headers: {
      "Content-Type": file.mediaType,
      "Content-Length": String(file.size),
      "Content-Disposition": "attachment; filename*=UTF-8''" + filename,
    },
  });
}

export async function DELETE(request, { params }) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  const { id: complaintId, fileId } = await params;
  const complaint = await getComplaint(user.id, complaintId);
  if (!complaint) {
    return Response.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  const data = await request.json().catch(() => null);
  if (data?.version !== complaint.version) {
    return Response.json(
      { error: "This draft changed. Reload before continuing." },
      { status: 409 },
    );
  }

  const updated = await reviseEvidenceDraft(db, complaint);
  if (!updated) {
    return Response.json(
      { error: "This draft changed. Reload before continuing." },
      { status: 409 },
    );
  }

  const { count } = await db.evidenceFile.deleteMany({
    where: { id: fileId, complaintId },
  });
  if (!count) {
    return Response.json(
      { error: "Evidence file not found." },
      { status: 404 },
    );
  }

  const files = await listEvidence(complaintId, db);
  return Response.json({ version: updated.version, files });
}
