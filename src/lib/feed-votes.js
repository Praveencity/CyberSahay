export async function voteTotals(client, ids, userId) {
  const where = { postId: { in: ids } };
  const totals = new Map(ids.map(id => [id, { upvotes: 0, downvotes: 0, myVote: 0 }]));
  const counts = await client.feedVote.groupBy({ by: ["postId", "value"], where, _count: true });
  for (const { postId, value, _count } of counts) {
    totals.get(postId)[value === 1 ? "upvotes" : "downvotes"] = _count;
  }
  if (userId) {
    const own = await client.feedVote.findMany({ where: { ...where, userId }, select: { postId: true, value: true } });
    for (const vote of own) totals.get(vote.postId).myVote = vote.value;
  }
  return totals;
}
