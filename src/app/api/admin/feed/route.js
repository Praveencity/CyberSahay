import { db } from "@/lib/db";
import { body, endpoint, fail, limit, owner, string } from "@/lib/security";
import { categories, sensitive } from "@/lib/workflow";

export const POST = endpoint(async (req) => {
  const user = await owner();
  if (user.role !== "ADMIN") fail(403, "Admin access required.");
  await limit("admin-feed:" + user.id, 30, 600);
  const data = await body(req);
  if (!categories.includes(data.category)) fail(400, "Choose a complaint type.");
  const topic = string(data.topic, 1, 1200, "Enter a post of up to 1,200 characters.");
  if (sensitive(topic)) fail(400, "Remove credentials or card details before publishing.");
  return db.feedPost.create({
    data: { adminAuthorId: user.id, category: data.category, topic },
    select: { id: true },
  });
});
