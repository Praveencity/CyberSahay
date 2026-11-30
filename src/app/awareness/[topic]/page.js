import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { guides } from "@/config/awareness";
import { AwarenessGuide } from "@/components/Resources";

// Load current editor notes when the server renders the requested guide.
export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }) {
  const [{ topic }, { lang: requestedLanguage }] = await Promise.all([params, searchParams]);

  // The guide catalog defines the valid topic slugs.
  if (!Object.hasOwn(guides, topic)) notFound();

  // The built-in guide still works when its optional database notes cannot load.
  const noteRows = await db.guideNote
    .findMany({ where: { topic }, select: { language: true, text: true } })
    .catch(() => []);
  const notesByLanguage = Object.fromEntries(
    noteRows.map(({ language, text }) => [language, text]),
  );
  return <AwarenessGuide slug={topic} notes={notesByLanguage} requestedLanguage={requestedLanguage} />;
}
