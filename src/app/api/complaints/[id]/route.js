import { db } from "@/lib/db";
import { body, endpoint, fail, owner } from "@/lib/security";
import { changes, commit, getComplaint } from "@/lib/complaints";
import { complaintWithEvidence } from "@/lib/evidence";
export const GET = endpoint(async (_req, ctx) =>
  complaintWithEvidence((await owner()).id, (await ctx.params).id),
);
export const PATCH = endpoint(async (req, ctx) => {
  const c = await getComplaint((await owner()).id, (await ctx.params).id);
  return { complaint: await commit(c, changes(await body(req), c)) };
});
export const DELETE = endpoint(async (req, ctx) => {
  const user = await owner();
  const { id } = await ctx.params;
  const result = await db.complaint.deleteMany({ where: { id, userId: user.id } });
  if (!result.count) fail(404, "Complaint not found.");
  return { deleted: true };
});
