import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { portalLanguages } from "../config/languages.js";

const derive = promisify(scrypt);

export const SESSION_MAX_AGE = 60 * 60 * 12; // 12 hours in seconds

// Require AUTH_SECRET from environment; never fall back to a hardcoded secret.
export function getSessionSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET environment variable must be configured.");
  }
  return secret;
}

// Create a signed session token containing user ID, session version, and expiration timestamp.
export function signSession(data) {
  const secret = getSessionSecret();
  const payloadObject = {
    uid: data.uid,
    version: data.version ?? 0,
    exp: data.exp ?? Date.now() + SESSION_MAX_AGE * 1000,
  };
  const payload = Buffer.from(JSON.stringify(payloadObject)).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

// Verify signature, payload structure, and server-side expiration of a session token.
export function verifySession(token) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    return null;
  }
  if (!token || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }

  const [payload, signature] = parts;
  const expectedSignature = createHmac("sha256", secret).update(payload).digest("base64url");
  const actualBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSignature);

  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    if (typeof parsed.uid !== "string" || parsed.uid.length === 0) {
      return null;
    }
    if (!Number.isInteger(parsed.version) || parsed.version < 0) {
      return null;
    }
    if (
      typeof parsed.exp !== "number" ||
      !Number.isFinite(parsed.exp) ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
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

// Compare the submitted password with the saved scrypt hash safely.
export async function matches(password, stored) {
  if (typeof password !== "string" || typeof stored !== "string") {
    return false;
  }

  const parts = stored.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return false;
  }

  const [salt, digestHex] = parts;
  if (!/^[0-9a-f]+$/i.test(digestHex) || digestHex.length !== 128) {
    return false;
  }

  const expected = Buffer.from(digestHex, "hex");
  const derived = await derive(password, salt, 64);
  if (derived.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(derived, expected);
}
