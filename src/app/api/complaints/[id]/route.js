import { db } from "@/lib/db";
import { body, endpoint, fail, owner } from "@/lib/security";
import { changes, commit, getComplaint } from "@/lib/complaints";
import { complaintWithEvidence } from "@/lib/evidence";
// Load the draft and attachment metadata together for the review screen.
export const GET = endpoint(async (_request, { params }) => {
  const { id: userId } = await owner();
  const { id: complaintId } = await params;
  return complaintWithEvidence(userId, complaintId);
});
export const PATCH = endpoint(async (request, { params }) => {
  const { id: userId } = await owner();
  const { id: complaintId } = await params;
  const complaint = await getComplaint(userId, complaintId);
  // Validate the edits and save them only if this draft version still matches.
  const updatedFields = changes(await body(request), complaint);
  return { complaint: await commit(complaint, updatedFields) };
});
export const DELETE = endpoint(async (_request, { params }) => {
  const { id: userId } = await owner();
  const { id: complaintId } = await params;
  // The database removes related evidence and the shared post with the draft.
  const { count } = await db.complaint.deleteMany({ where: { id: complaintId, userId } });
  if (!count) fail(404, "Complaint not found.");
  return { deleted: true };
});
