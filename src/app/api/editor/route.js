import { db } from "@/lib/db";
import { current, validLanguage } from "@/lib/auth";
import { guides } from "@/config/awareness";
import { invalidRequestOrigin } from "@/lib/origin";

// GET & PUT /api/editor — Used by the Guide Editor page (EDITOR role) to load and publish safety notes.
function noteKey(topic, lang) {
  if (!Object.hasOwn(guides, topic)) {
    return { error: "Unknown guide." };
  }
  if (!validLanguage(lang)) {
    return { error: "Invalid language." };
  }
  return { topic, language: lang };
}

export async function GET(request) {
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }
  if (user.role !== "EDITOR") {
    return Response.json(
      { error: "Editor access required." },
      { status: 403 },
    );
  }

  const params = new URL(request.url).searchParams;
  const key = noteKey(params.get("topic"), params.get("language"));
  if (key.error) {
    return Response.json(
      { error: key.error },
      { status: 400 },
    );
  }

  const note = await db.guideNote.findUnique({ where: { topic_language: key } });
  return Response.json({
    text: note?.text ?? "",
    version: note?.version ?? 0,
  });
}

export async function PUT(request) {
  const originError = invalidRequestOrigin(request);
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
  if (user.role !== "EDITOR") {
    return Response.json(
      { error: "Editor access required." },
      { status: 403 },
    );
  }

  const data = await request.json().catch(() => null);
  if (!data || typeof data !== "object") {
    return Response.json(
      { error: "Invalid request." },
      { status: 400 },
    );
  }

  const key = noteKey(data.topic, data.language);
  if (key.error) {
    return Response.json(
      { error: key.error },
      { status: 400 },
    );
  }

  if (typeof data.text !== "string" || data.text.length > 2400) {
    return Response.json(
      { error: "Invalid field." },
      { status: 400 },
    );
  }

  const text = data.text.trim();
  const version = data.version;
  if (!Number.isInteger(version) || version < 0) {
    return Response.json(
      { error: "Invalid version." },
      { status: 400 },
    );
  }

  if (version === 0) {
    try {
      await db.guideNote.create({ data: { ...key, text } });
    } catch (e) {
      if (e.code === "P2002") {
        return Response.json(
          { error: "Another editor saved changes. Reload the current note." },
          { status: 409 },
        );
      }
      throw e;
    }
  } else {
    const { count } = await db.guideNote.updateMany({
      where: { ...key, version },
      data: { text, version: { increment: 1 } },
    });
    if (!count) {
      return Response.json(
        { error: "Another editor saved changes. Reload the current note." },
        { status: 409 },
      );
    }
  }

  return Response.json({ text, version: version + 1 });
}
