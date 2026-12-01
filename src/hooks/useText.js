"use client";

import { useLanguage } from "@/components/layout/LanguageProvider";
import { words } from "@/locales/portal";

// Returns active language, setter, inline translator t(), and dictionary lookup w().
export function useText() {
  const { lang, setLang, t } = useLanguage();
  return { lang, setLang, t, w: (key) => words(key, lang) };
}
