import test from "node:test";
import assert from "node:assert/strict";
import {
  ADMIN_RATE_LIMIT,
  enforceAdminRateLimit,
  parseAdminFeedId,
  parseJsonObject,
  requireAdminUser,
  validateAdminFeedInput,
  validateRoleUpdatePayload,
} from "../src/lib/admin.js";
import { invalidRequestOrigin } from "../src/lib/origin.js";
import { checkRateLimit, rateLimitExceededResponse } from "../src/lib/rate-limit.js";

function createFakeRateLimitClient() {
  const buckets = new Map();

  const tx = {
    rateBucket: {
      async findUnique({ where }) {
        return buckets.get(where.id) ?? null;
      },
      async upsert({ where, create, update }) {
        const next = buckets.has(where.id) ? { ...update } : { ...create };
        buckets.set(where.id, next);
        return next;
      },
      async update({ where, data }) {
        const current = buckets.get(where.id);
        const updated = {
          ...current,
          hits: current.hits + (data.hits?.increment ?? 0),
        };
        buckets.set(where.id, updated);
        return updated;
      },
    },
  };

  return {
    buckets,
    async $transaction(callback) {
      return callback(tx);
    },
  };
}

test("requireAdminUser enforces signed-in ADMIN access on the server", async () => {
  const visitorResponse = requireAdminUser(null);
  assert.equal(visitorResponse?.status, 401);

  const memberResponse = requireAdminUser({ id: "u_member", role: "MEMBER" });
  assert.equal(memberResponse?.status, 403);

  const editorResponse = requireAdminUser({ id: "u_editor", role: "EDITOR" });
  assert.equal(editorResponse?.status, 403);

  assert.equal(requireAdminUser({ id: "u_admin", role: "ADMIN" }), null);
});

test("validateRoleUpdatePayload prevents ADMIN escalation and redundant role writes", () => {
  assert.deepEqual(
    validateRoleUpdatePayload({
      id: "user_123",
      currentRole: "MEMBER",
      role: "ADMIN",
    }),
    {
      ok: false,
      status: 400,
      error: "Choose Member or Guide editor.",
    }
  );

  assert.deepEqual(
    validateRoleUpdatePayload({
      id: "user_123",
      currentRole: "ADMIN",
      role: "MEMBER",
    }),
    {
      ok: false,
      status: 400,
      error: "Choose Member or Guide editor.",
    }
  );

  assert.deepEqual(
    validateRoleUpdatePayload({
      id: "user_123",
      currentRole: "MEMBER",
      role: "MEMBER",
    }),
    {
      ok: false,
      status: 400,
      error: "Selected role matches the account's current role.",
    }
  );

  assert.deepEqual(
    validateRoleUpdatePayload({
      id: "   ",
      currentRole: "MEMBER",
      role: "EDITOR",
    }),
    {
      ok: false,
      status: 400,
      error: "Invalid field.",
    }
  );

  assert.deepEqual(
    validateRoleUpdatePayload({
      id: " user_123 ",
      currentRole: "MEMBER",
      role: "EDITOR",
    }),
    {
      ok: true,
      id: "user_123",
      currentRole: "MEMBER",
      role: "EDITOR",
    }
  );
});

test("validateAdminFeedInput and parseAdminFeedId enforce categories, length, and sensitive checks", () => {
  assert.equal(
    validateAdminFeedInput({ category: "unknown", topic: "Stay alert." }).ok,
    false
  );

  assert.equal(
    validateAdminFeedInput({ category: "payment", topic: "   " }).ok,
    false
  );

  assert.equal(
    validateAdminFeedInput({ category: "payment", topic: "a".repeat(1201) }).ok,
    false
  );

  assert.equal(
    validateAdminFeedInput({
      category: "payment",
      topic: "Never share OTP 123456 with callers.",
    }).ok,
    false
  );

  assert.equal(
    parseAdminFeedId({ id: 0 }).ok,
    false
  );

  assert.equal(
    parseAdminFeedId({ id: "not-a-number" }).ok,
    false
  );

  assert.deepEqual(
    validateAdminFeedInput(
      {
        id: 42,
        category: "payment",
        topic: "  Pause and verify payment requests directly in your UPI app.  ",
      },
      { requireId: true }
    ),
    {
      ok: true,
      id: 42,
      category: "payment",
      topic: "Pause and verify payment requests directly in your UPI app.",
    }
  );
});

test("parseJsonObject accepts plain objects and rejects arrays or invalid JSON", async () => {
  const validRequest = new Request("http://127.0.0.1:3000/api/admin/feed", {
    method: "POST",
    body: JSON.stringify({ category: "payment" }),
  });
  assert.deepEqual(await parseJsonObject(validRequest), { category: "payment" });

  const arrayRequest = new Request("http://127.0.0.1:3000/api/admin/feed", {
    method: "POST",
    body: JSON.stringify(["payment"]),
  });
  assert.equal(await parseJsonObject(arrayRequest), null);
});

test("invalidRequestOrigin blocks cross-site origins and allows legitimate application origins", (t) => {
  const prevOrigin = process.env.APP_ORIGIN;
  t.after(() => {
    if (prevOrigin === undefined) {
      delete process.env.APP_ORIGIN;
    } else {
      process.env.APP_ORIGIN = prevOrigin;
    }
  });

  process.env.APP_ORIGIN = "https://cybersahay.example";

  const crossSiteRequest = new Request("http://127.0.0.1:3000/api/admin/accounts", {
    method: "POST",
    headers: {
      "sec-fetch-site": "cross-site",
      origin: "https://attacker.example",
    },
  });
  assert.equal(invalidRequestOrigin(crossSiteRequest)?.status, 403);

  const mismatchedOriginRequest = new Request("http://127.0.0.1:3000/api/admin/accounts", {
    method: "POST",
    headers: {
      origin: "https://attacker.example",
    },
  });
  assert.equal(invalidRequestOrigin(mismatchedOriginRequest)?.status, 403);

  const sameOriginRequest = new Request("http://127.0.0.1:3000/api/admin/accounts", {
    method: "POST",
    headers: {
      origin: "http://127.0.0.1:3000",
    },
  });
  assert.equal(invalidRequestOrigin(sameOriginRequest), null);

  const configuredOriginRequest = new Request("http://127.0.0.1:3000/api/admin/accounts", {
    method: "POST",
    headers: {
      origin: "https://cybersahay.example",
    },
  });
  assert.equal(invalidRequestOrigin(configuredOriginRequest), null);
});

test("checkRateLimit and enforceAdminRateLimit throttle bursts cleanly", async () => {
  const client = createFakeRateLimitClient();
  const baseTime = new Date("2026-12-03T10:00:00.000Z");

  const first = await checkRateLimit({
    bucketId: "test:bucket",
    limit: 2,
    windowMs: 60_000,
    now: baseTime,
    client,
  });
  assert.deepEqual(first, { limited: false, remaining: 1 });

  const second = await checkRateLimit({
    bucketId: "test:bucket",
    limit: 2,
    windowMs: 60_000,
    now: new Date(baseTime.getTime() + 5_000),
    client,
  });
  assert.deepEqual(second, { limited: false, remaining: 0 });

  const third = await checkRateLimit({
    bucketId: "test:bucket",
    limit: 2,
    windowMs: 60_000,
    now: new Date(baseTime.getTime() + 10_000),
    client,
  });
  assert.deepEqual(third, { limited: true, retryAfterSeconds: 50 });

  const tooManyResponse = rateLimitExceededResponse(third.retryAfterSeconds);
  assert.equal(tooManyResponse.status, 429);
  assert.equal(tooManyResponse.headers.get("Retry-After"), "50");

  for (let i = 0; i < ADMIN_RATE_LIMIT; i += 1) {
    const allowed = await enforceAdminRateLimit({
      userId: "admin_1",
      action: "accounts-update",
      client,
    });
    assert.equal(allowed, null);
  }

  const blocked = await enforceAdminRateLimit({
    userId: "admin_1",
    action: "accounts-update",
    client,
  });
  assert.equal(blocked?.status, 429);
});
