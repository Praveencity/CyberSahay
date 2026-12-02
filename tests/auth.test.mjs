import test from "node:test";
import assert from "node:assert/strict";
import {
  hash,
  matches,
  signSession,
  validEmail,
  validLanguage,
  verifySession,
} from "../src/lib/session.js";
import { accountLimits, authReturnPath, validAccountName, validPassword } from "../src/lib/account-validation.js";
import { draftReply, generateFormalNarrative } from "../src/lib/ai.js";
import { buildComplaintDocument, formatComplaintText } from "../src/lib/complaints/document.js";

test("shared account rules preserve the password policy and protected return paths", () => {
  assert.equal(validPassword("legacy"), true);
  assert.equal(validPassword("legacy", true), false);
  assert.equal(validPassword("x".repeat(accountLimits.passwordMin), true), true);
  assert.equal(validPassword("x".repeat(accountLimits.passwordMax + 1)), false);
  assert.equal(validAccountName("   "), false);
  assert.equal(validAccountName("x".repeat(accountLimits.name + 1)), false);

  assert.equal(authReturnPath("/assistant?suggest=message"), "/assistant?suggest=message");
  assert.equal(authReturnPath("/complaints/test?edit=1"), "/complaints/test?edit=1");
  assert.equal(authReturnPath("/admin/"), "/admin");
  for (const next of ["https://example.com/assistant", "//example.com/assistant", "//[", "/login", "/assistant/../../external", ["/assistant"]]) {
    assert.equal(authReturnPath(next), "/dashboard");
  }
});

test("session signing and verification enforce AUTH_SECRET, expiry, and integrity", (t) => {
  const prevSecret = process.env.AUTH_SECRET;
  t.after(() => {
    if (prevSecret === undefined) {
      delete process.env.AUTH_SECRET;
    } else {
      process.env.AUTH_SECRET = prevSecret;
    }
  });

  // 1. Missing or short AUTH_SECRET fails closed.
  delete process.env.AUTH_SECRET;
  assert.throws(() => signSession({ uid: "user_1", version: 0 }), /AUTH_SECRET/);
  assert.equal(verifySession("anything.here"), null);

  process.env.AUTH_SECRET = "too-short";
  assert.throws(() => signSession({ uid: "user_1", version: 0 }), /AUTH_SECRET/);
  assert.equal(verifySession("anything.here"), null);

  // 2. Valid session signs and verifies cleanly.
  process.env.AUTH_SECRET = "test-secret-key-with-plenty-of-length";
  const token = signSession({ uid: "user_1", version: 2 });
  const verified = verifySession(token);
  assert.equal(verified?.uid, "user_1");
  assert.equal(verified?.version, 2);
  assert.ok(verified?.exp > Date.now());

  // 3. Tampered payload or signature is rejected.
  const [payload, sig] = token.split(".");
  assert.equal(verifySession(`${payload}.tampered${sig.slice(8)}`), null);
  const forgedPayload = Buffer.from(
    JSON.stringify({ uid: "admin_1", version: 2, exp: Date.now() + 60_000 }),
  ).toString("base64url");
  assert.equal(verifySession(`${forgedPayload}.${sig}`), null);

  // 4. Expired or malformed tokens are rejected.
  const expired = signSession({ uid: "user_1", version: 0, exp: Date.now() - 1000 });
  assert.equal(verifySession(expired), null);
  assert.equal(verifySession(null), null);
  assert.equal(verifySession("no-dot-token"), null);

  const negativeVersion = signSession({ uid: "user_1", version: -1 });
  assert.equal(verifySession(negativeVersion), null);
});

test("password hashing and verification reject malformed hashes safely", async () => {
  const stored = await hash("StrongPass#2026");
  assert.equal(await matches("StrongPass#2026", stored), true);
  assert.equal(await matches("WrongPassword", stored), false);

  for (const malformed of [null, undefined, "", "nodot", "salt.", ".deadbeef", "salt.nothex", "salt.abcd"]) {
    assert.equal(await matches("StrongPass#2026", malformed), false);
  }
});

test("account validators normalize emails and validate portal languages", () => {
  assert.equal(validEmail("  User@Example.COM "), "user@example.com");
  assert.equal(validEmail("invalid-email"), null);
  assert.equal(validEmail(123), null);

  assert.equal(validLanguage("en"), true);
  assert.equal(validLanguage("hi"), true);
  assert.equal(validLanguage("pa"), true);
  assert.equal(validLanguage("hi-Latn"), true);
  assert.equal(validLanguage("fr"), false);
});

test("AI narrative generation falls back when AI returns Devanagari in Hinglish or throws", async (t) => {
  const keys = ["AI_API_KEY", "AI_MODEL", "AI_BASE_URL"];
  const prev = keys.map((k) => process.env[k]);
  t.after(() =>
    keys.forEach((k, i) => {
      if (prev[i] === undefined) {
        delete process.env[k];
      } else {
        process.env[k] = prev[i];
      }
    }),
  );

  process.env.AI_API_KEY = "test-key";
  process.env.AI_MODEL = "test-model";
  delete process.env.AI_BASE_URL;

  const mock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      choices: [{ message: { content: JSON.stringify({ narrative: "मेरे खाते से पैसे कट गए।" }) } }],
    }),
  );

  const fallbackNarrative = await generateFormalNarrative({
    category: "payment",
    answers: {
      description: "Mere account se ₹5,000 kat gaye",
      date: "today",
      amount: "5000",
    },
    language: "hi-Latn",
    createdAt: "2026-11-30T10:00:00.000Z",
  });
  assert.doesNotMatch(fallbackNarrative, /[\u0900-\u097F]/);
  assert.match(fallbackNarrative, /₹5,000/);

  mock.mock.mockImplementation(async () => new Response(null, { status: 500 }));
  const draft = await draftReply({
    answers: { description: "Fake job fee scam of ₹3,000" },
    opening: true,
    language: "en",
  });
  assert.equal(draft.message.source, "aiUnavailable");
});

test("sensitive credentials are redacted cleanly in both structured document and plain text", () => {
  const complaint = {
    id: "cmp_redact01",
    category: "payment",
    language: "en",
    createdAt: "2026-11-30T10:00:00.000Z",
    answers: {
      description: "Money debited after fake helpline call.",
      date: "today",
      platform: "PhonePe",
      amount: "2000",
      suspect: "My OTP was 123456",
      reference: "432100001234",
    },
  };

  const doc = buildComplaintDocument(complaint, []);
  const text = formatComplaintText(complaint, []);

  assert.equal(doc.suspectText, "");
  assert.doesNotMatch(text, /123456/);
  assert.match(text, /432100001234/);
});
