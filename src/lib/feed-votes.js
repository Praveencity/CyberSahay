export async function voteTotals(client, ids, userId) {
  const where = { postId: { in: ids } };
  // Posts without votes still need zero totals in the API response.
  const totals = new Map(ids.map(id => [id, { upvotes: 0, downvotes: 0, myVote: 0 }]));
  // Count votes in PostgreSQL by post and vote direction.
  const counts = await client.feedVote.groupBy({ by: ["postId", "value"], where, _count: true });
  for (const { postId, value, _count } of counts) {
    totals.get(postId)[value === 1 ? "upvotes" : "downvotes"] = _count;
  }
  if (userId) {
    const own = await client.feedVote.findMany({ where: { ...where, userId }, select: { postId: true, value: true } });
    for (const { postId, value } of own) totals.get(postId).myVote = value;
  }
  return totals;
}
