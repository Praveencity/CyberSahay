import { db } from "@/lib/db";
import { body, endpoint, fail, limit, owner, string } from "@/lib/security";
import { categories, sensitive } from "@/lib/workflow";

export const POST = endpoint(async (request) => {
  // Publishing requires the current database role.
  const user = await owner();
  if (user.role !== "ADMIN") fail(403, "Admin access required.");
  await limit("admin-feed:" + user.id, 30, 600);
  const { category, topic: submittedTopic } = await body(request);
  if (!categories.includes(category)) fail(400, "Choose a complaint type.");
  const topic = string(submittedTopic, 1, 1200, "Enter a post of up to 1,200 characters.");
  // Screen the text before it becomes public.
  if (sensitive(topic)) fail(400, "Remove credentials or card details before publishing.");
  return db.feedPost.create({
    data: { adminAuthorId: user.id, category, topic },
    select: { id: true },
  });
});
