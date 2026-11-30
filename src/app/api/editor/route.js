import { db } from "@/lib/db";
import {
  body,
  endpoint,
  fail,
  language,
  owner,
  string,
  limit,
} from "@/lib/security";
import { guides } from "@/config/awareness";

async function requireEditor() {
  const user = await owner();
  if (user.role !== "EDITOR") fail(403, "Editor access required.");
  return user;
}

function noteKey(topic, lang) {
  if (!Object.hasOwn(guides, topic)) fail(400, "Unknown guide.");
  return { topic, language: language(lang) };
}
export const GET = endpoint(async (req) => {
  await requireEditor();
  const params = new URL(req.url).searchParams;
  const where = { topic_language: noteKey(params.get("topic"), params.get("language")) };
  const note = await db.guideNote.findUnique({ where });
  return { text: note?.text ?? "", version: note?.version ?? 0 };
});
export const PUT = endpoint(async (req) => {
  const editor = await requireEditor();
  await limit("publish:" + editor.id, 60, 600);
  const { topic, language: lang, text: submittedText, version } = await body(req);
  const identity = noteKey(topic, lang);
  const text = string(submittedText, 0, 2400);
  if (!Number.isInteger(version) || version < 0)
    fail(400, "Invalid version.");
  // Version zero represents a note that has never been saved.
  if (version === 0) {
    try {
      await db.guideNote.create({ data: { ...identity, text } });
    } catch (e) {
      if (e.code === "P2002")
        fail(409, "Another editor saved changes. Reload the current note.");
      throw e;
    }
  } else {
    // Save only the version the editor originally loaded.
    const { count } = await db.guideNote.updateMany({
      where: { ...identity, version },
      data: { text, version: { increment: 1 } },
    });
    if (!count)
      fail(409, "Another editor saved changes. Reload the current note.");
  }
  return { text, version: version + 1 };
});
