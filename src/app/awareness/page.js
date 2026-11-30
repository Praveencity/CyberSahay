import { Awareness } from "@/components/Resources";

export default async function Page({ searchParams }) {
  // The URL controls the library tab, category and requested language.
  const { group, lang, view } = await searchParams;
  return (
    <Awareness
      showFeed={view === "feed"}
      selectedGroup={typeof group === "string" ? group : "all"}
      requestedLanguage={lang}
      savedOnly={view === "saved"}
    />
  );
}
