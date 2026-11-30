import { endpoint, body, owner, limit, string } from "@/lib/security";
import { chatTurn, getComplaint } from "@/lib/complaints";
// This chat endpoint receives the complaint ID in the JSON body.
export const POST = endpoint(async (request) => {
  const { id: userId } = await owner();
  const answer = await body(request);
  await limit("chat:" + userId, 60, 60);

  const complaintId = string(answer.complaintId, 1, 100);
  const complaint = await getComplaint(userId, complaintId);
  return { complaint: await chatTurn(complaint, answer) };
});
