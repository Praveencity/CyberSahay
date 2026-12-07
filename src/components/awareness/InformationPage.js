"use client";

import { useLanguage } from "@/components/layout/LanguageProvider";
import { informationPagesCopy } from "@/config/awareness/languages";
import { OfficialReportingCard } from "./AwarenessShared";

export default function InformationPage({ kind }) {
  const { t } = useLanguage();
  // The About, Terms, and Privacy routes select copy through this shared component.
  const page = informationPagesCopy[kind];

  return (
    <main className="reading">
      <h1>{t(...page.title)}</h1>
      <p>{t(...page.body)}</p>
      {page.extraParagraphs?.map((paragraph, index) => (
        <p key={index}>{t(...paragraph)}</p>
      ))}
      <OfficialReportingCard />
    </main>
  );
}
