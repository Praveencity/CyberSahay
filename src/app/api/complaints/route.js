import { db } from "@/lib/db";
import { body, endpoint, language, limit, owner } from "@/lib/security";
import { getComplaint } from "@/lib/complaints";
export const GET = endpoint(async (req) => {
  const { id: userId } = await owner();
  const params = new URL(req.url).searchParams;
  const cursor = params.get("cursor");
  const filter = params.get("filter");
  const before = cursor ? await getComplaint(userId, cursor, db, { createdAt: true }) : null;
  const where = {
    userId,
    ...(filter === "generated" && { status: "DOCUMENT_GENERATED" }),
    ...(filter === "drafts" && { status: { not: "DOCUMENT_GENERATED" } }),
    ...(before && {
      OR: [
        { createdAt: { lt: before.createdAt } },
        { createdAt: before.createdAt, id: { lt: cursor } },
      ],
    }),
  };
  const page = db.complaint.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 21,
    select: {
      id: true,
      category: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      language: true,
      version: true,
    },
  });
  let rows;
  let stats;
  if (params.get("stats") === "0") {
    rows = await page;
  } else {
    const [complaints, counts] = await db.$transaction([
      page,
      db.complaint.groupBy({ by: ["status"], where: { userId }, _count: { _all: true } }),
    ], { isolationLevel: "RepeatableRead" });
    rows = complaints;
    const total = counts.reduce((sum, group) => sum + group._count._all, 0);
    const generated = counts.find((group) => group.status === "DOCUMENT_GENERATED")?._count._all ?? 0;
    stats = { total, generated, drafts: total - generated };
  }
  return {
    complaints: rows.slice(0, 20),
    nextCursor: rows.length > 20 ? rows[19].id : null,
    stats,
  };
});
export const POST = endpoint(async (req) => {
  const user = await owner(),
    d = await body(req);
  await limit("create:" + user.id, 30, 3600);
  return {
    complaint: await db.complaint.create({
      data: {
        userId: user.id,
        category: "other",
        language: language(d.language || user.language),
      },
    }),
  };
});
