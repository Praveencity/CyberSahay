import { invalidComplaintOrigin } from "@/lib/complaints/origin";
import { db } from "@/lib/db";
import { current } from "@/lib/auth";
import { getComplaint } from "@/lib/complaints/operations";
import { summaryOptions } from "@/config/feed";

const publicFields = { category: true, topic: true };

// Community feed sharing endpoints used by the FeedSharing panel on the Review page.
export async function GET(_request, context) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const complaint = await getComplaint(user.id, id, db, {
    feedPost: { select: publicFields },
  });
  if (!complaint) {
    return Response.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  return Response.json({ post: complaint.feedPost });
}

export async function POST(request, context) {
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

  const { id } = await context.params;
  const data = await request.json().catch(() => null);
  const complaint = await getComplaint(user.id, id);
  if (!complaint) {
    return Response.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  if (data?.version !== complaint.version) {
    return Response.json(
      { error: "This draft changed. Reload before continuing." },
      { status: 409 },
    );
  }

  if (!complaint.answers.description?.trim() || !summaryOptions(complaint.category).includes(data.topic)) {
    return Response.json(
      { error: "Choose a summary for this complaint." },
      { status: 400 },
    );
  }

  const post = await db.feedPost.upsert({
    where: { complaintId: id },
    create: { complaintId: id, category: complaint.category, topic: data.topic },
    update: {},
    select: publicFields,
  });
  return Response.json({ post });
}

export async function DELETE(request, context) {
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

  const { id } = await context.params;
  await db.feedPost.deleteMany({
    where: { complaintId: id, complaint: { userId: user.id } },
  });
  return Response.json({ post: null });
}
