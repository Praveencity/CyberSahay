import { db } from "./db.js";

// Simple fixed-window rate limiter backed by PostgreSQL RateBucket rows.
export async function checkRateLimit({
  bucketId,
  limit,
  windowMs,
  now = new Date(),
  client = db,
}) {
  const nowMs = now.getTime();
  const nextExpiry = new Date(nowMs + windowMs);

  const result = await client.$transaction(async (tx) => {
    const existing = await tx.rateBucket.findUnique({
      where: { id: bucketId },
      select: { hits: true, expiresAt: true },
    });

    if (!existing || existing.expiresAt.getTime() <= nowMs) {
      await tx.rateBucket.upsert({
        where: { id: bucketId },
        create: { id: bucketId, hits: 1, expiresAt: nextExpiry },
        update: { hits: 1, expiresAt: nextExpiry },
      });
      return { limited: false, remaining: Math.max(0, limit - 1) };
    }

    if (existing.hits >= limit) {
      const remainingMs = existing.expiresAt.getTime() - nowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
      return { limited: true, retryAfterSeconds };
    }

    const updated = await tx.rateBucket.update({
      where: { id: bucketId },
      data: { hits: { increment: 1 } },
      select: { hits: true },
    });

    return {
      limited: false,
      remaining: Math.max(0, limit - updated.hits),
    };
  });

  return result;
}

export function rateLimitExceededResponse(retryAfterSeconds = 60) {
  return Response.json(
    { error: "Too many requests. Please wait a moment and try again." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
      },
    }
  );
}
