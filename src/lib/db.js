import { PrismaClient } from "@prisma/client";
// Reuse the client across development module reloads.
export const db = globalThis.portalDatabase ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalThis.portalDatabase = db;
