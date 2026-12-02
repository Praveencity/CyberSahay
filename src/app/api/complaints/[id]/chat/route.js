import { invalidComplaintOrigin } from "@/lib/complaints/origin";
import { listEvidence } from "@/lib/complaints/evidence";
import { current } from "@/lib/auth";
import { chatChanges, commit, getComplaint } from "@/lib/complaints/operations";

// POST /api/complaints/[id]/chat — Called by the Assistant chat form on each reply.
// Flow: verify owner, load context, validate the assistance turn and save the updated draft.
export async function POST(request, { params }) {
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

  const answer = await request.json().catch(() => null);
  if (!answer || typeof answer !== "object" || Array.isArray(answer)) {
    return Response.json(
      { error: "Invalid request." },
      { status: 400 },
    );
  }

  const edits = await chatChanges(complaint, answer, await listEvidence(complaint.id));
  if (edits.error) {
    return Response.json(
      { error: edits.error },
      { status: edits.status },
    );
  }

  const updatedComplaint = await commit(complaint, edits.data);
  if (!updatedComplaint) {
    return Response.json(
      { error: "This draft changed. Reload before continuing." },
      { status: 409 },
    );
  }

  return Response.json({ complaint: updatedComplaint });
}
