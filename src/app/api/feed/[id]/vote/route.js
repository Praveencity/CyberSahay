import { db } from "@/lib/db";
import { current } from "@/lib/auth";
import { voteTotals } from "@/lib/feed";

// PUT /api/feed/[id]/vote — Saves, updates, or clears (value=0) the signed-in user's vote on a feed post.
export async function PUT(request, context) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0 || postId > 2147483647) {
    return Response.json(
      { error: "Post not found." },
      { status: 404 },
    );
  }

  const data = await request.json().catch(() => null);
  const value = data?.value;
  if (![1, -1, 0].includes(value)) {
    return Response.json(
      { error: "Invalid vote." },
      { status: 400 },
    );
  }

  const post = await db.feedPost.findUnique({
    where: { id: postId },
    select: { id: true },
  });
  if (!post) {
    return Response.json(
      { error: "Post not found." },
      { status: 404 },
    );
  }

  if (value === 0) {
    await db.feedVote.deleteMany({
      where: { postId, userId: user.id },
    });
  } else {
    await db.feedVote.upsert({
      where: { postId_userId: { postId, userId: user.id } },
      create: { postId, userId: user.id, value },
      update: { value },
    });
  }

  const totals = await voteTotals(db, [postId], user.id);
  return Response.json(totals.get(postId));
}
