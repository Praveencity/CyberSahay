import { categories, sensitive } from "./complaints/workflow.js";
import { checkRateLimit, rateLimitExceededResponse } from "./rate-limit.js";

export const MANAGED_ROLES = ["MEMBER", "EDITOR"];
export const FEED_TOPIC_MAX_LENGTH = 1200;
export const ADMIN_RATE_LIMIT = 40;
export const ADMIN_RATE_WINDOW_MS = 60_000;

const MAX_POSTGRES_INT = 2147483647;

// Parse a JSON request body and ensure it is a plain non-array object.
export async function parseJsonObject(request) {
  const data = await request.json().catch(() => null);
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return null;
  }

  return data;
}

// Ensure the requester is signed in and holds the server-verified ADMIN role.
export function requireAdminUser(user) {
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 }
    );
  }

  if (user.role !== "ADMIN") {
    return Response.json(
      { error: "Admin access required." },
      { status: 403 }
    );
  }

  return null;
}

// Apply fixed-window rate limiting to sensitive admin actions.
export async function enforceAdminRateLimit({ userId, action, client }) {
  const limitResult = await checkRateLimit({
    bucketId: `admin:${action}:${userId}`,
    limit: ADMIN_RATE_LIMIT,
    windowMs: ADMIN_RATE_WINDOW_MS,
    client,
  });

  if (limitResult.limited) {
    return rateLimitExceededResponse(limitResult.retryAfterSeconds);
  }

  return null;
}

// Validate account role updates and prevent assigning the ADMIN role or sending redundant writes.
export function validateRoleUpdatePayload(data) {
  if (
    !data ||
    !MANAGED_ROLES.includes(data.currentRole) ||
    !MANAGED_ROLES.includes(data.role)
  ) {
    return {
      ok: false,
      status: 400,
      error: "Choose Member or Guide editor.",
    };
  }

  if (typeof data.id !== "string" || !data.id.trim() || data.id.length > 100) {
    return {
      ok: false,
      status: 400,
      error: "Invalid field.",
    };
  }

  if (data.currentRole === data.role) {
    return {
      ok: false,
      status: 400,
      error: "Selected role matches the account's current role.",
    };
  }

  return {
    ok: true,
    id: data.id.trim(),
    currentRole: data.currentRole,
    role: data.role,
  };
}

// Parse and validate an administrative awareness post ID.
export function parseAdminFeedId(data) {
  const rawId = data?.id;
  if (typeof rawId === "string" && !rawId.trim()) {
    return {
      ok: false,
      status: 400,
      error: "Invalid field.",
    };
  }

  const postId = Number(rawId);
  if (!Number.isInteger(postId) || postId <= 0 || postId > MAX_POSTGRES_INT) {
    return {
      ok: false,
      status: 400,
      error: "Invalid field.",
    };
  }

  return {
    ok: true,
    id: postId,
  };
}

// Validate category, length, and basic sensitive-detail checks for admin awareness posts.
export function validateAdminFeedInput(data, { requireId = false } = {}) {
  let postId = null;
  if (requireId) {
    const idCheck = parseAdminFeedId(data);
    if (!idCheck.ok) {
      return idCheck;
    }
    postId = idCheck.id;
  }

  const category = data?.category;
  if (!categories.includes(category)) {
    return {
      ok: false,
      status: 400,
      error: "Choose a complaint type.",
    };
  }

  const rawTopic = typeof data?.topic === "string" ? data.topic : "";
  const topic = rawTopic.trim();
  if (!topic || rawTopic.length > FEED_TOPIC_MAX_LENGTH) {
    return {
      ok: false,
      status: 400,
      error: "Enter a post of up to 1,200 characters.",
    };
  }

  if (sensitive(topic)) {
    return {
      ok: false,
      status: 400,
      error: "Remove credentials or card details before publishing.",
    };
  }

  return {
    ok: true,
    id: postId,
    category,
    topic,
  };
}
