import { generateFormalNarrative } from "@/lib/ai";
import { confirmedComplaint, documentLanguageFor, draftAvailable } from "@/lib/complaints/assistance";
import { invalidComplaintOrigin } from "@/lib/complaints/origin";
import { db } from "@/lib/db";
import { current } from "@/lib/auth";
import { changes, commit, getComplaint } from "@/lib/complaints/operations";
import { complaintWithEvidence, listEvidence } from "@/lib/complaints/evidence";

// GET /api/complaints/[id] — Loads a single draft and its attached evidence files for Assistant/Review.
export async function GET(_request, { params }) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  const { id: complaintId } = await params;
  const result = await complaintWithEvidence(user.id, complaintId);
  if (!result) {
    return Response.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  return Response.json(result);
}

// PATCH /api/complaints/[id] — Saves edits from the Review form (checks draft version to avoid overwriting).
export async function PATCH(request, { params }) {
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

  const { id: complaintId } = await params;
  const complaint = await getComplaint(user.id, complaintId);
  if (!complaint) {
    return Response.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  const edits = await request.json().catch(() => null);
  if (!edits || typeof edits !== "object" || Array.isArray(edits)) {
    return Response.json(
      { error: "Invalid request." },
      { status: 400 },
    );
  }

  const files = edits.workspace ? await listEvidence(complaint.id) : [];
  const updatedFields = changes(edits, complaint, files);
  if (updatedFields.error) {
    return Response.json(
      { error: updatedFields.error },
      { status: updatedFields.status },
    );
  }

  const draft = confirmedComplaint({ ...complaint, ...updatedFields.data });
  const shouldGenerateNarrative =
    edits.narrative === undefined &&
    draftAvailable(draft.answers) &&
    (edits.regenerateNarrative === true ||
      edits.documentLanguage !== undefined ||
      edits.answers !== undefined ||
      edits.category !== undefined ||
      edits.relatedCategories !== undefined);

  if (shouldGenerateNarrative) {
    const language = documentLanguageFor(draft);
    const narrative = await generateFormalNarrative({ ...draft, language });
    if (narrative) {
      updatedFields.data.answers._narrative = narrative;
      updatedFields.data.answers._narrativeLanguage = language;
      updatedFields.data.answers._narrativeValidated = true;
    }
  }

  const updatedComplaint = await commit(complaint, updatedFields.data);
  if (!updatedComplaint) {
    return Response.json(
      { error: "This draft changed. Reload before continuing." },
      { status: 409 },
    );
  }

  return Response.json({ complaint: updatedComplaint });
}

// DELETE /api/complaints/[id] — Deletes the draft along with its evidence and any shared feed post.
export async function DELETE(request, { params }) {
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

  const { id: complaintId } = await params;
  const { count } = await db.complaint.deleteMany({
    where: { id: complaintId, userId: user.id },
  });
  if (!count) {
    return Response.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  return Response.json({ deleted: true });
}
