import { db } from "@/lib/db";
import { current, validEmail } from "@/lib/auth";
import { invalidRequestOrigin } from "@/lib/origin";
import {
  enforceAdminRateLimit,
  MANAGED_ROLES,
  parseJsonObject,
  requireAdminUser,
  validateRoleUpdatePayload,
} from "@/lib/admin";

// POST /api/admin/accounts — Look up a Member or Guide editor account by email for role management.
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
    action: "accounts-lookup",
  });
  if (rateLimitError) {
    return rateLimitError;
  }

  const data = await parseJsonObject(request);
  const email = validEmail(data?.email);
  if (!email) {
    return Response.json(
      { error: "Invalid email address." },
      { status: 400 }
    );
  }

  const account = await db.user.findUnique({
    where: {
      email,
      role: { in: MANAGED_ROLES },
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  if (!account) {
    return Response.json(
      { error: "No member or editor found for this email." },
      { status: 404 }
    );
  }

  return Response.json({ account });
}

// PATCH /api/admin/accounts — Update a Member or Guide editor role with optimistic concurrency protection.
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
    action: "accounts-update",
  });
  if (rateLimitError) {
    return rateLimitError;
  }

  const data = await parseJsonObject(request);
  const validation = validateRoleUpdatePayload(data);
  if (!validation.ok) {
    return Response.json(
      { error: validation.error },
      { status: validation.status }
    );
  }

  // Require the expected current role in the WHERE clause so concurrent role edits fail safely.
  const { count } = await db.user.updateMany({
    where: {
      id: validation.id,
      role: validation.currentRole,
    },
    data: {
      role: validation.role,
    },
  });

  if (count === 0) {
    return Response.json(
      { error: "Account access changed. Look up the account again." },
      { status: 409 }
    );
  }

  return Response.json({ role: validation.role });
}
