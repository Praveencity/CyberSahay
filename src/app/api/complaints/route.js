import { db } from "@/lib/db";
import { body, endpoint, language, limit, owner } from "@/lib/security";
import { getComplaint } from "@/lib/complaints";

const pageSize = 20;

export const GET = endpoint(async (req) => {
  const { id: userId } = await owner();
  const params = new URL(req.url).searchParams;
  const cursor = params.get("cursor");
  const filter = params.get("filter");
  const before = cursor ? await getComplaint(userId, cursor, db, { createdAt: true }) : null;
  // Sort by creation time and ID so equal timestamps paginate consistently.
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
    // One extra row tells the client whether another page exists.
    take: pageSize + 1,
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
    // Read the listing and its counts from the same database snapshot.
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
    complaints: rows.slice(0, pageSize),
    nextCursor: rows.length > pageSize ? rows[pageSize - 1].id : null,
    stats,
  };
});
export const POST = endpoint(async (req) => {
  const user = await owner();
  const { language: requestedLanguage } = await body(req);
  await limit("create:" + user.id, 30, 3600);
  return {
    complaint: await db.complaint.create({
      data: {
        userId: user.id,
        category: "other",
        language: language(requestedLanguage || user.language),
      },
    }),
  };
});
