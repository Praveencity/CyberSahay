import { db } from "@/lib/db";
import { voteTotals } from "@/lib/feed-votes";
import { current, endpoint, fail } from "@/lib/security";
import { categories, label } from "@/lib/workflow";

const pageSize = 20;
const categoryLanguages = ["en", "hi", "pa", "hi-Latn"];

export const GET = endpoint(async (req) => {
  const params = new URL(req.url).searchParams;
  const type = params.get("type") || "";
  const query = (params.get("q") || "").trim().toLowerCase();
  const before = params.get("before");
  if ((type && !categories.includes(type)) || query.length > 100 ||
      (before !== null && (!/^[1-9]\d{0,9}$/.test(before) || Number(before) > 2147483647)))
    fail(400, "Invalid feed filter.");
  // Search words can match the category labels or the public summary.
  const words = query.split(/\s+/);
  const matches = categories.filter(id => !type || type === id).map(category => {
    const name = [category, ...categoryLanguages.map(lang => label(category, lang))].join(" ").toLowerCase();
    const missingWords = words.filter(word => !name.includes(word));
    return {
      category,
      AND: missingWords.map(word => ({
        topic: { contains: word.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" },
      })),
    };
  });
  const rows = await db.feedPost.findMany({
    where: { OR: matches, ...(before && { id: { lt: Number(before) } }) },
    orderBy: { id: "desc" },
    select: { id: true, category: true, topic: true, sharedAt: true, adminAuthorId: true },
    take: pageSize + 1,
  });
  const user = await current();
  const page = rows.slice(0, pageSize);
  // Read the public counts and the viewer’s own vote from the same snapshot.
  const votes = await db.$transaction(tx => voteTotals(tx, page.map(post => post.id), user?.id), {
    isolationLevel: "RepeatableRead",
  });
  return {
    canVote: Boolean(user),
    // Expose an Admin badge while keeping the author’s account ID private.
    posts: page.map(({ adminAuthorId, ...post }) => ({
      ...post, ...(adminAuthorId && { source: "admin" }), ...votes.get(post.id),
    })),
    next: rows.length > pageSize ? page.at(-1).id : null,
  };
});
