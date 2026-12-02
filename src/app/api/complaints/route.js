import { hasFact } from "@/lib/complaints/assistance";
import { invalidComplaintOrigin } from "@/lib/complaints/origin";
import { db } from "@/lib/db";
import { current, validLanguage } from "@/lib/auth";
import { getComplaint } from "@/lib/complaints/operations";

const pageSize = 20;

// GET /api/complaints — Used by Dashboard & Complaints listing to load the user's drafts and status counts.
export async function GET(request) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  const params = new URL(request.url).searchParams;
  const cursor = params.get("cursor");
  const filter = params.get("filter");

  const where = { userId: user.id };
  if (filter === "generated") {
    where.status = "DOCUMENT_GENERATED";
  }
  if (filter === "drafts") {
    where.status = { not: "DOCUMENT_GENERATED" };
  }

  if (cursor) {
    const previous = await getComplaint(user.id, cursor, db, { createdAt: true });
    if (!previous) {
      return Response.json(
        { error: "Complaint not found." },
        { status: 404 },
      );
    }
    where.OR = [
      { createdAt: { lt: previous.createdAt } },
      { createdAt: previous.createdAt, id: { lt: cursor } },
    ];
  }

  const withTitles = params.get("titles") === "1";
  const rows = await db.complaint.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: pageSize + 1,
    select: {
      id: true,
      category: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      language: true,
      version: true,
      ...(withTitles && { answers: true }),
    },
  });

  let stats;
  if (params.get("stats") !== "0") {
    const counts = await db.complaint.groupBy({
      by: ["status"],
      where: { userId: user.id },
      _count: { _all: true },
    });
    let total = 0;
    let generated = 0;
    for (const group of counts) {
      total += group._count._all;
      if (group.status === "DOCUMENT_GENERATED") {
        generated = group._count._all;
      }
    }
    stats = { total, generated, drafts: total - generated };
  }

  return Response.json({
    complaints: rows.slice(0, pageSize).map(({ answers, ...item }) => {
      const description = answers?.description;
      return hasFact(description)
        ? { ...item, title: description.replace(/\s+/g, " ").slice(0, 110) }
        : item;
    }),
    nextCursor: rows.length > pageSize ? rows[pageSize - 1].id : null,
    stats,
  });
}

// POST /api/complaints — Called by the Assistant on the first text message to create a blank draft.
export async function POST(request) {
  const originError = invalidComplaintOrigin(request);
  if (originError) return originError;
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  const data = await request.json().catch(() => ({}));
  const lang = data?.language || user.language;
  if (!validLanguage(lang)) {
    return Response.json(
      { error: "Invalid language." },
      { status: 400 },
    );
  }

  const complaint = await db.complaint.create({
    data: {
      userId: user.id,
      category: "other",
      language: lang,
    },
  });
  return Response.json({ complaint });
}
