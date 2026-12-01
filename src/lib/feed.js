// Count each post's votes and include the current user's selection.
export async function voteTotals(client, ids, userId) {
  const where = { postId: { in: ids } };

  // Start every post with zero counts so posts without votes still have totals.
  const totals = new Map();
  for (const postId of ids) {
    totals.set(postId, { upvotes: 0, downvotes: 0, myVote: 0 });
  }

  const counts = await client.feedVote.groupBy({
    by: ["postId", "value"],
    where,
    _count: true,
  });
  for (const { postId, value, _count } of counts) {
    const post = totals.get(postId);
    if (value === 1) {
      post.upvotes = _count;
    } else {
      post.downvotes = _count;
    }
  }

  if (userId) {
    const viewerVotes = await client.feedVote.findMany({
      where: { ...where, userId },
      select: { postId: true, value: true },
    });
    for (const vote of viewerVotes) {
      totals.get(vote.postId).myVote = vote.value;
    }
  }

  return totals;
}
