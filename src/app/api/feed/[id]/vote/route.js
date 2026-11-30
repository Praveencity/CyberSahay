import { db } from "@/lib/db";
import { body, endpoint, fail, owner } from "@/lib/security";
import { voteTotals } from "@/lib/feed-votes";

export const PUT = endpoint(async (req, ctx) => {
  const { id: userId } = await owner();
  const { id } = await ctx.params;
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647) fail(404, "Post not found.");
  const postId = Number(id);
  const { value } = await body(req);
  if (![1, -1, 0].includes(value)) fail(400, "Invalid vote.");
  return db.$transaction(async tx => {
    // Lock the post while changing the vote and reading its new totals.
    const rows = await tx.$queryRaw`SELECT "id" FROM "FeedPost" WHERE "id" = ${postId} FOR UPDATE`;
    if (!rows.length) fail(404, "Post not found.");
    // Zero clears the vote. Other values replace or create this user’s vote.
    if (value === 0) {
      await tx.feedVote.deleteMany({ where: { postId, userId } });
    } else {
      await tx.feedVote.upsert({
        where: { postId_userId: { postId, userId } },
        create: { postId, userId, value }, update: { value },
      });
    }
    return (await voteTotals(tx, [postId], userId)).get(postId);
  });
});
