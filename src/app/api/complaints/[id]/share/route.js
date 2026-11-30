import { db } from "@/lib/db";
import { body, endpoint, fail, owner } from "@/lib/security";
import { checkVersion, getComplaint } from "@/lib/complaints";
import { summaryOptions } from "@/config/feed";

const publicFields = { category: true, topic: true };

export const GET = endpoint(async (_req, ctx) => {
  const complaint = await getComplaint((await owner()).id, (await ctx.params).id, db, {
    feedPost: { select: publicFields },
  });
  return { post: complaint.feedPost };
});

export const POST = endpoint(async (req, ctx) => {
  const user = await owner();
  const { id } = await ctx.params;
  const data = await body(req);
  const c = await getComplaint(user.id, id);
  checkVersion(data, c);
  if (!c.answers.description?.trim() || !summaryOptions(c.category).includes(data.topic))
    fail(400, "Choose a summary for this complaint.");
  const post = await db.feedPost.upsert({
    where: { complaintId: id },
    create: { complaintId: id, category: c.category, topic: data.topic },
    update: {},
    select: publicFields,
  });
  return { post };
});

export const DELETE = endpoint(async (_req, ctx) => {
  const user = await owner();
  await db.feedPost.deleteMany({ where: { complaintId: (await ctx.params).id, complaint: { userId: user.id } } });
  return { post: null };
});
