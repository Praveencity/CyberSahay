import { db } from "@/lib/db";
import {
  clearSession,
  current,
  hash,
  matches,
  publicFields,
  setSession,
  validEmail,
  validLanguage,
} from "@/lib/auth";

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    language: user.language,
  };
}

async function logoutUser() {
  await clearSession();
  return Response.json({ user: null });
}

async function registerUser(data) {
  const email = validEmail(data.email);
  if (!email) {
    return Response.json({ error: "Invalid email address." }, { status: 400 });
  }

  if (typeof data.password !== "string" || data.password.length < 12 || data.password.length > 256) {
    return Response.json({ error: "Use a password of 12 to 256 characters." }, { status: 400 });
  }

  const name = typeof data.name === "string" ? data.name.trim() : "";
  if (!name || data.name.length > 100) {
    return Response.json({ error: "Invalid field." }, { status: 400 });
  }

  const lang = data.language || "en";
  if (!validLanguage(lang)) {
    return Response.json({ error: "Invalid language." }, { status: 400 });
  }

  let user;
  try {
    user = await db.user.create({
      data: {
        email,
        name,
        passwordHash: await hash(data.password),
        language: lang,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      return Response.json({ error: "An account already exists for this email." }, { status: 409 });
    }
    throw error;
  }

  await setSession(user.id, user.sessionVersion);
  return Response.json({ user: toPublicUser(user) });
}

async function loginUser(data) {
  const email = validEmail(data.email);
  if (!email) {
    return Response.json({ error: "Invalid email address." }, { status: 400 });
  }

  if (typeof data.password !== "string" || data.password.length < 1 || data.password.length > 256) {
    return Response.json({ error: "Use a password of 12 to 256 characters." }, { status: 400 });
  }

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await matches(data.password, user.passwordHash))) {
    return Response.json({ error: "Invalid email or password." }, { status: 401 });
  }

  if (data.adminLogin === true && user.role !== "ADMIN") {
    return Response.json({ error: "This account does not have Admin access." }, { status: 403 });
  }

  await setSession(user.id, user.sessionVersion);
  return Response.json({ user: toPublicUser(user) });
}

async function updateProfile(user, data) {
  const name = typeof data.name === "string" ? data.name.trim() : "";
  if (!name || data.name.length > 100) {
    return Response.json({ error: "Invalid field." }, { status: 400 });
  }

  if (!validLanguage(data.language)) {
    return Response.json({ error: "Invalid language." }, { status: 400 });
  }

  const updatedUser = await db.user.update({
    where: { id: user.id },
    data: { name, language: data.language },
    select: publicFields,
  });
  return Response.json({ user: updatedUser });
}

async function verifyCurrentPassword(userId, password) {
  if (typeof password !== "string" || password.length < 1 || password.length > 256) {
    return { error: "Use a password of 12 to 256 characters.", status: 400 };
  }

  const record = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const ok = await matches(password, record.passwordHash);
  if (!ok) {
    return { error: "Incorrect current password.", status: 403 };
  }
  return { ok: true };
}

async function clearComplaints(user, data) {
  const check = await verifyCurrentPassword(user.id, data.password);
  if (check.error) {
    return Response.json({ error: check.error }, { status: check.status });
  }

  await db.complaint.deleteMany({ where: { userId: user.id } });
  return Response.json({ user });
}

async function deleteAccount(user, data) {
  const check = await verifyCurrentPassword(user.id, data.password);
  if (check.error) {
    return Response.json({ error: check.error }, { status: check.status });
  }

  await db.user.delete({ where: { id: user.id } });
  await clearSession();
  return Response.json({ user: null });
}

async function changePassword(user, data) {
  const check = await verifyCurrentPassword(user.id, data.password);
  if (check.error) {
    return Response.json({ error: check.error }, { status: check.status });
  }

  if (typeof data.newPassword !== "string" || data.newPassword.length < 12 || data.newPassword.length > 256) {
    return Response.json({ error: "Use a password of 12 to 256 characters." }, { status: 400 });
  }

  // Incrementing sessionVersion invalidates all older cookies on other devices.
  const updatedUser = await db.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hash(data.newPassword),
      sessionVersion: { increment: 1 },
    },
  });
  await setSession(user.id, updatedUser.sessionVersion);
  return Response.json({ user });
}

// GET /api/account — Returns the signed-in user's public profile (or null).
export async function GET() {
  const user = await current();
  return Response.json({ user });
}

// POST /api/account — Handles login, registration, logout, profile updates, password change, and deletion.
export async function POST(request) {
  const data = await request.json().catch(() => null);
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  if (data.action === "logout") {
    return logoutUser();
  }
  if (data.action === "register") {
    return registerUser(data);
  }
  if (data.action === "login") {
    return loginUser(data);
  }

  const user = await current();
  if (!user) {
    return Response.json({ error: "Please sign in." }, { status: 401 });
  }

  if (data.action === "update") {
    return updateProfile(user, data);
  }
  if (data.action === "clear") {
    return clearComplaints(user, data);
  }
  if (data.action === "delete") {
    return deleteAccount(user, data);
  }
  if (data.action === "password") {
    return changePassword(user, data);
  }

  return Response.json({ error: "Unknown action." }, { status: 400 });
}
