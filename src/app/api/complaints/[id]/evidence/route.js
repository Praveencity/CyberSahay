import { invalidComplaintOrigin } from "@/lib/complaints/origin";
import { db } from "@/lib/db";
import { chatChanges, commit, getComplaint } from "@/lib/complaints/operations";
import {
  checkStorage,
  complaintWithEvidence,
  evidenceMetadata,
  hasMaxEvidence,
  listEvidence,
  reviseEvidenceDraft,
  uploadedEvidence,
} from "@/lib/complaints/evidence";
import { current } from "@/lib/auth";

// GET & POST /api/complaints/[id]/evidence — Lists or attaches evidence files on an existing draft.
// In chat mode, POST processes the message and attaches the file in the same transaction.
export async function GET(_request, { params }) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  const { id: complaintId } = await params;
  const result = await complaintWithEvidence(user.id, complaintId, { version: true });
  if (!result) {
    return Response.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  return Response.json({
    version: result.complaint.version,
    files: result.files,
  });
}

export async function POST(request, context) {
  const originError = invalidComplaintOrigin(request);
  if (originError) {
    return originError;
  }
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const currentComplaint = await getComplaint(user.id, id);
  if (!currentComplaint) {
    return Response.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  const form = await request.formData().catch(() => null);
  if (!form) {
    return Response.json(
      { error: "Invalid evidence upload." },
      { status: 400 },
    );
  }

  if (form.get("version") !== String(currentComplaint.version)) {
    return Response.json(
      { error: "This draft changed. Reload before continuing." },
      { status: 409 },
    );
  }

  const uploaded = await uploadedEvidence(form);
  if (uploaded.error) {
    return Response.json(
      { error: uploaded.error },
      { status: uploaded.status },
    );
  }
  const file = uploaded.file;

  const storageError = await checkStorage(db, user.id, file.size);
  if (storageError) {
    return Response.json({ error: storageError.error }, { status: storageError.status });
  }

  const existingFiles = await listEvidence(currentComplaint.id, db);
  if (hasMaxEvidence(existingFiles)) {
    return Response.json({ error: "A complaint can have up to 5 evidence files." }, { status: 400 });
  }

  const answer = form.get("answer");
  let edits;
  if (form.has("answer")) {
    edits = await chatChanges(
      currentComplaint,
      { text: answer, version: currentComplaint.version },
      existingFiles,
      true
    );
    if (edits.error) {
      return Response.json({ error: edits.error }, { status: edits.status });
    }
  }

  const result = await db.$transaction(async (tx) => {
    const complaint = edits
      ? await commit(currentComplaint, edits.data, tx)
      : await reviseEvidenceDraft(tx, currentComplaint);
    if (!complaint) {
      return null;
    }

    const saved = await tx.evidenceFile.create({
      data: { ...file, complaintId: currentComplaint.id },
      select: evidenceMetadata,
    });
    return {
      version: complaint.version,
      files: [...existingFiles, saved],
      ...(edits && { complaint }),
    };
  });
  if (!result) {
    return Response.json({ error: "This draft changed. Reload before continuing." }, { status: 409 });
  }
  return Response.json(result);
}
