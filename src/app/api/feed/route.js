import { db } from "@/lib/db";
import { voteTotals } from "@/lib/feed";
import { current } from "@/lib/auth";
import { categories, label } from "@/lib/complaints/workflow";

const pageSize = 20;
const categoryLanguages = ["en", "hi", "pa", "hi-Latn"];

// Match search words against either the category name or the post text.
function buildSearchFilter(type, query) {
  const words = query.split(/\s+/).filter(Boolean);
  const allowedCategories = type ? [type] : categories;

  return allowedCategories.map((category) => {
    const categoryText = [category, ...categoryLanguages.map((lang) => label(category, lang))]
      .join(" ")
      .toLowerCase();
    const topicWords = words.filter((word) => !categoryText.includes(word));
    return {
      category,
      AND: topicWords.map((word) => ({
        topic: { contains: word, mode: "insensitive" },
      })),
    };
  });
}

// GET /api/feed — Public endpoint called by CommunityFeed to search and paginate shared posts.
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const type = params.get("type") || "";
  const query = (params.get("q") || "").trim().toLowerCase();
  const before = params.get("before");

  if (type && !categories.includes(type)) {
    return Response.json(
      { error: "Invalid feed filter." },
      { status: 400 },
    );
  }

  let beforeId = null;
  if (before !== null) {
    beforeId = Number(before);
    if (!Number.isInteger(beforeId) || beforeId <= 0 || beforeId > 2147483647) {
      return Response.json(
        { error: "Invalid feed filter." },
        { status: 400 },
      );
    }
  }

  if (query.length > 100) {
    return Response.json(
      { error: "Invalid feed filter." },
      { status: 400 },
    );
  }

  const where = { OR: buildSearchFilter(type, query) };
  if (beforeId) {
    where.id = { lt: beforeId };
  }

  const rows = await db.feedPost.findMany({
    where,
    orderBy: { id: "desc" },
    select: { id: true, category: true, topic: true, sharedAt: true, adminAuthorId: true },
    take: pageSize + 1,
  });

  const user = await current();
  const page = rows.slice(0, pageSize);
  const votes = await voteTotals(db, page.map((post) => post.id), user?.id);

  return Response.json({
    canVote: Boolean(user),
    posts: page.map(({ adminAuthorId, ...post }) => ({
      ...post,
      ...(adminAuthorId && { source: "admin" }),
      ...votes.get(post.id),
    })),
    next: rows.length > pageSize ? page.at(-1).id : null,
  });
}
