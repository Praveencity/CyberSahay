import { db } from "@/lib/db";
import { current } from "@/lib/auth";
import { voteTotals } from "@/lib/feed";
import { invalidRequestOrigin } from "@/lib/origin";
import {
  enforceAdminRateLimit,
  parseAdminFeedId,
  parseJsonObject,
  requireAdminUser,
  validateAdminFeedInput,
} from "@/lib/admin";

const ADMIN_POST_LIMIT = 50;

// GET /api/admin/feed — Load standalone awareness posts created by the signed-in Admin.
export async function GET() {
  const user = await current();
  const authError = requireAdminUser(user);
  if (authError) {
    return authError;
  }

  // Only fetch standalone administrative posts owned by this admin (never complaint-linked posts).
  const posts = await db.feedPost.findMany({
    where: {
      adminAuthorId: user.id,
      complaintId: null,
    },
    orderBy: [
      { sharedAt: "desc" },
      { id: "desc" },
    ],
    take: ADMIN_POST_LIMIT,
    select: {
      id: true,
      category: true,
      topic: true,
      sharedAt: true,
    },
  });

  const ids = posts.map((post) => post.id);
  const totals = ids.length > 0 ? await voteTotals(db, ids, user.id) : new Map();

  const items = posts.map((post) => {
    const counts = totals.get(post.id) ?? { upvotes: 0, downvotes: 0 };
    return {
      id: post.id,
      category: post.category,
      topic: post.topic,
      sharedAt: post.sharedAt,
      upvotes: counts.upvotes,
      downvotes: counts.downvotes,
    };
  });

  return Response.json({ posts: items });
}

// POST /api/admin/feed — Publish a general cyber awareness post to the community feed.
export async function POST(request) {
  const originError = invalidRequestOrigin(request);
  if (originError) {
    return originError;
  }

  const user = await current();
  const authError = requireAdminUser(user);
  if (authError) {
    return authError;
  }

  const rateLimitError = await enforceAdminRateLimit({
    userId: user.id,
    action: "feed-write",
  });
  if (rateLimitError) {
    return rateLimitError;
  }

  const data = await parseJsonObject(request);
  const validation = validateAdminFeedInput(data);
  if (!validation.ok) {
    return Response.json(
      { error: validation.error },
      { status: validation.status }
    );
  }

  const post = await db.feedPost.create({
    data: {
      adminAuthorId: user.id,
      category: validation.category,
      topic: validation.topic,
    },
    select: {
      id: true,
      category: true,
      topic: true,
      sharedAt: true,
    },
  });

  return Response.json({
    id: post.id,
    post: {
      ...post,
      upvotes: 0,
      downvotes: 0,
    },
  });
}

// PATCH /api/admin/feed — Update an existing standalone awareness post created by this Admin.
export async function PATCH(request) {
  const originError = invalidRequestOrigin(request);
  if (originError) {
    return originError;
  }

  const user = await current();
  const authError = requireAdminUser(user);
  if (authError) {
    return authError;
  }

  const rateLimitError = await enforceAdminRateLimit({
    userId: user.id,
    action: "feed-write",
  });
  if (rateLimitError) {
    return rateLimitError;
  }

  const data = await parseJsonObject(request);
  const validation = validateAdminFeedInput(data, { requireId: true });
  if (!validation.ok) {
    return Response.json(
      { error: validation.error },
      { status: validation.status }
    );
  }

  const updated = await db.feedPost.updateMany({
    where: {
      id: validation.id,
      adminAuthorId: user.id,
      complaintId: null,
    },
    data: {
      category: validation.category,
      topic: validation.topic,
    },
  });

  if (updated.count === 0) {
    return Response.json(
      { error: "Awareness post not found." },
      { status: 404 }
    );
  }

  const post = await db.feedPost.findFirst({
    where: {
      id: validation.id,
      adminAuthorId: user.id,
      complaintId: null,
    },
    select: {
      id: true,
      category: true,
      topic: true,
      sharedAt: true,
    },
  });

  return Response.json({ post });
}

// DELETE /api/admin/feed — Delete an existing standalone awareness post created by this Admin.
export async function DELETE(request) {
  const originError = invalidRequestOrigin(request);
  if (originError) {
    return originError;
  }

  const user = await current();
  const authError = requireAdminUser(user);
  if (authError) {
    return authError;
  }

  const rateLimitError = await enforceAdminRateLimit({
    userId: user.id,
    action: "feed-write",
  });
  if (rateLimitError) {
    return rateLimitError;
  }

  const data = await parseJsonObject(request);
  const idCheck = parseAdminFeedId(data);
  if (!idCheck.ok) {
    return Response.json(
      { error: idCheck.error },
      { status: idCheck.status }
    );
  }

  const deleted = await db.feedPost.deleteMany({
    where: {
      id: idCheck.id,
      adminAuthorId: user.id,
      complaintId: null,
    },
  });

  if (deleted.count === 0) {
    return Response.json(
      { error: "Awareness post not found." },
      { status: 404 }
    );
  }

  return Response.json({
    deleted: true,
    id: idCheck.id,
  });
}
