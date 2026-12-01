import { PrismaClient } from "@prisma/client";

// Reuse the Prisma client across hot reloads in development.
export const db = globalThis.portalDatabase ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.portalDatabase = db;
}
