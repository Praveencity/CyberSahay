import { assistanceView, hasFact } from "@/lib/complaints/assistance";
import { invalidComplaintOrigin } from "@/lib/complaints/origin";
import { db } from "@/lib/db";
import { current, validLanguage } from "@/lib/auth";
import { getComplaint } from "@/lib/complaints/operations";

const pageSize = 20;

const listFields = {
  id: true,
  category: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  language: true,
  version: true,
};
const latestFirst = [{ updatedAt: "desc" }, { id: "desc" }];

function countComplaints(userId) {
  return db.complaint.groupBy({ by: ["status"], where: { userId }, _count: { _all: true } });
}

function complaintStats(counts) {
  const total = counts.reduce((sum, group) => sum + group._count._all, 0);
  const generated = counts.find(({ status }) => status === "DOCUMENT_GENERATED")?._count._all ?? 0;
  return { total, generated, drafts: total - generated };
}

async function dashboardSummary(userId) {
  const [complaints, unfinished, counts] = await db.$transaction([
    db.complaint.findMany({ where: { userId }, orderBy: latestFirst, take: 5, select: listFields }),
    db.complaint.findFirst({
      where: { userId, status: { not: "DOCUMENT_GENERATED" } },
      orderBy: latestFirst,
      select: { ...listFields, answers: true },
    }),
    countComplaints(userId),
  ], { isolationLevel: "RepeatableRead" });

  let latestDraft = null;
  if (unfinished) {
    const { answers, ...summary } = unfinished;
    const { importantMissing, ready } = assistanceView({ ...summary, answers });
    latestDraft = { ...summary, importantMissing: importantMissing.slice(0, 3), ready };
  }

  return Response.json({ complaints, latestDraft, stats: complaintStats(counts) }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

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
  if (params.get("view") === "dashboard") {
    return dashboardSummary(user.id);
  }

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
    select: { ...listFields, ...(withTitles && { answers: true }) },
  });

  const stats = params.get("stats") === "0" ? undefined : complaintStats(await countComplaints(user.id));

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
  if (originError) {
    return originError;
  }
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
