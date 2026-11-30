import { Awareness } from "@/components/Resources";

export default async function Page({ searchParams }) {
  const { group, lang, view } = await searchParams;
  return (
    <Awareness showFeed={view === "feed"} selectedGroup={typeof group === "string" ? group : "all"} requestedLanguage={lang} savedOnly={view === "saved"} />
  );
}
