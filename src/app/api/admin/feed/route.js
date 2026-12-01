import { db } from "@/lib/db";
import { current } from "@/lib/auth";
import { categories, sensitive } from "@/lib/complaints/workflow";

// POST /api/admin/feed — Used by the AdminFeed form to publish an awareness post to the community feed.
export async function POST(request) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }
  if (user.role !== "ADMIN") {
    return Response.json(
      { error: "Admin access required." },
      { status: 403 },
    );
  }

  const data = await request.json().catch(() => null);
  const category = data?.category;
  if (!categories.includes(category)) {
    return Response.json(
      { error: "Choose a complaint type." },
      { status: 400 },
    );
  }

  const topic = typeof data?.topic === "string" ? data.topic.trim() : "";
  if (!topic || data.topic.length > 1200) {
    return Response.json(
      { error: "Enter a post of up to 1,200 characters." },
      { status: 400 },
    );
  }

  if (sensitive(topic)) {
    return Response.json(
      { error: "Remove credentials or card details before publishing." },
      { status: 400 },
    );
  }

  const post = await db.feedPost.create({
    data: { adminAuthorId: user.id, category, topic },
    select: { id: true },
  });
  return Response.json(post);
}
