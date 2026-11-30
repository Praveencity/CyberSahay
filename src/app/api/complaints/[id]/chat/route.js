import { body, endpoint, limit, owner } from "@/lib/security";
import { chatTurn, getComplaint } from "@/lib/complaints";
// Apply one answer to a complaint owned by the signed-in user.
export const POST = endpoint(async (request, { params }) => {
  const { id: userId } = await owner();
  await limit("chat:" + userId, 60, 60);

  // Next.js resolves the complaint ID from the [id] segment of the URL.
  const { id: complaintId } = await params;
  const complaint = await getComplaint(userId, complaintId);
  const answer = await body(request);
  return { complaint: await chatTurn(complaint, answer) };
});
