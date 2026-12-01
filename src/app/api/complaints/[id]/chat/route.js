import { current } from "@/lib/auth";
import { chatChanges, commit, getComplaint } from "@/lib/complaints/operations";

// POST /api/complaints/[id]/chat — Called by the Assistant chat form on each reply.
// Flow: verify owner -> load draft -> apply answer & pick next question -> save updated draft.
export async function POST(request, { params }) {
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

  const edits = await chatChanges(complaint, answer);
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
