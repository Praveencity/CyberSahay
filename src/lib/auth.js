import { cookies } from "next/headers";
import { db } from "./db";
import {
  hash,
  matches,
  SESSION_MAX_AGE,
  signSession,
  validEmail,
  validLanguage,
  verifySession,
} from "./session";

const COOKIE_NAME = "portal_session";

export { hash, matches, signSession, validEmail, validLanguage, verifySession };

export const publicFields = {
  role: true,
  id: true,
  name: true,
  email: true,
  language: true,
};

export async function setSession(uid, version = 0) {
  const cookieStore = await cookies();
  const token = signSession({ uid, version });
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

// Find the signed-in account in PostgreSQL, or return null for visitors and stale sessions.
export async function current() {
  const cookieStore = await cookies();
  const session = verifySession(cookieStore.get(COOKIE_NAME)?.value);
  if (!session) {
    return null;
  }

  return db.user.findFirst({
    where: { id: session.uid, sessionVersion: session.version },
    select: publicFields,
  });
}
