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

// Account API used by Header, Login, Register, and Profile forms.
// GET returns the currently signed-in user (or null).
export async function GET() {
  const user = await current();
  return Response.json({ user });
}

// POST dispatches account actions: "login", "register", "logout", "update", "password", "clear", "delete".
export async function POST(request) {
  const data = await request.json().catch(() => null);
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return Response.json(
      { error: "Invalid request." },
      { status: 400 },
    );
  }

  if (data.action === "logout") {
    await clearSession();
    return Response.json({ user: null });
  }

  if (data.action !== "register" && data.action !== "login") {
    return updateAccount(data);
  }

  const email = validEmail(data.email);
  if (!email) {
    return Response.json(
      { error: "Invalid email address." },
      { status: 400 },
    );
  }

  let user;
  if (data.action === "register") {
    if (typeof data.password !== "string" || data.password.length < 12 || data.password.length > 256) {
      return Response.json(
        { error: "Use a password of 12 to 256 characters." },
        { status: 400 },
      );
    }

    const name = typeof data.name === "string" ? data.name.trim() : "";
    if (!name || data.name.length > 100) {
      return Response.json(
        { error: "Invalid field." },
        { status: 400 },
      );
    }

    const lang = data.language || "en";
    if (!validLanguage(lang)) {
      return Response.json(
        { error: "Invalid language." },
        { status: 400 },
      );
    }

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
        return Response.json(
          { error: "An account already exists for this email." },
          { status: 409 },
        );
      }
      throw error;
    }
  } else {
    if (typeof data.password !== "string" || data.password.length < 1 || data.password.length > 256) {
      return Response.json(
        { error: "Use a password of 12 to 256 characters." },
        { status: 400 },
      );
    }

    user = await db.user.findUnique({ where: { email } });
    if (!user || !(await matches(data.password, user.passwordHash))) {
      return Response.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    if (data.adminLogin === true && user.role !== "ADMIN") {
      return Response.json(
        { error: "This account does not have Admin access." },
        { status: 403 },
      );
    }
  }

  await setSession(user.id, user.sessionVersion);
  return Response.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      language: user.language,
    },
  });
}

async function updateAccount(data) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  if (data.action === "update") {
    const name = typeof data.name === "string" ? data.name.trim() : "";
    if (!name || data.name.length > 100) {
      return Response.json(
        { error: "Invalid field." },
        { status: 400 },
      );
    }

    if (!validLanguage(data.language)) {
      return Response.json(
        { error: "Invalid language." },
        { status: 400 },
      );
    }

    const updatedUser = await db.user.update({
      where: { id: user.id },
      data: { name, language: data.language },
      select: publicFields,
    });
    return Response.json({ user: updatedUser });
  }

  if (!["clear", "delete", "password"].includes(data.action)) {
    return Response.json(
      { error: "Unknown action." },
      { status: 400 },
    );
  }

  if (typeof data.password !== "string" || data.password.length < 1 || data.password.length > 256) {
    return Response.json(
      { error: "Use a password of 12 to 256 characters." },
      { status: 400 },
    );
  }

  const record = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  const passwordMatches = await matches(data.password, record.passwordHash);
  if (!passwordMatches) {
    return Response.json(
      { error: "Incorrect current password." },
      { status: 403 },
    );
  }

  if (data.action === "clear") {
    await db.complaint.deleteMany({ where: { userId: user.id } });
    return Response.json({ user });
  }

  if (data.action === "delete") {
    await db.user.delete({ where: { id: user.id } });
    await clearSession();
    return Response.json({ user: null });
  }

  if (typeof data.newPassword !== "string" || data.newPassword.length < 12 || data.newPassword.length > 256) {
    return Response.json(
      { error: "Use a password of 12 to 256 characters." },
      { status: 400 },
    );
  }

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
