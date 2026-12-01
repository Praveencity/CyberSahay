import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { portalLanguages } from "../config/languages";
import { db } from "./db";

const derive = promisify(scrypt);
const COOKIE_NAME = "portal_session";
const SESSION_MAX_AGE = 60 * 60 * 12;

export const publicFields = {
  role: true,
  id: true,
  name: true,
  email: true,
  language: true,
};

function sessionSecret() {
  return process.env.AUTH_SECRET || "dev-secret";
}

export function signSession(data) {
  const payload = Buffer.from(JSON.stringify(data)).toString("base64url");
  const sig = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySession(token) {
  if (!token || typeof token !== "string") {
    return null;
  }

  const [payload, sig] = token.split(".");
  if (!payload || !sig) {
    return null;
  }

  const expected = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  const actualBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

export async function setSession(uid, version = 0) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, signSession({ uid, version }), {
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

// Find the signed-in account, or return null for a visitor.
export async function current() {
  const cookieStore = await cookies();
  const session = verifySession(cookieStore.get(COOKIE_NAME)?.value);
  if (!session?.uid) {
    return null;
  }

  return db.user.findFirst({
    where: { id: session.uid, sessionVersion: session.version ?? 0 },
    select: publicFields,
  });
}

export function validLanguage(value) {
  return typeof value === "string" && Object.hasOwn(portalLanguages, value);
}

export function validEmail(value) {
  if (typeof value !== "string") {
    return null;
  }
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return null;
  }
  return email;
}

// Store the random salt alongside the scrypt digest so login can repeat the derivation.
export async function hash(password) {
  const salt = randomBytes(16).toString("hex");
  const digest = await derive(password, salt, 64);
  return salt + "." + digest.toString("hex");
}

// Compare the submitted password with the hash saved at registration.
export async function matches(password, stored) {
  const [salt, digest] = stored.split(".");
  if (!salt || !digest) {
    return false;
  }
  return timingSafeEqual(
    await derive(password, salt, 64),
    Buffer.from(digest, "hex"),
  );
}
