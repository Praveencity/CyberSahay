"use client";
import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { portalLanguages } from "@/config/languages";
import { hinglishUi } from "@/locales/hinglish-ui";

const Language = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setCurrentLanguage] = useState("en");
  useEffect(() => {
    // Restore the browser's language preference.
    const saved = document.cookie.match(
      /(?:^|; )language=([^;]+)(?:;|$)/,
    )?.[1];
    if (Object.hasOwn(portalLanguages, saved)) {
      setCurrentLanguage(saved);
    }
  }, []);
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  function setLang(value, onChange) {
    if (!Object.hasOwn(portalLanguages, value)) {
      return;
    }

    function commit() {
      onChange?.();
      setCurrentLanguage(value);
      document.cookie = "language=" + value + "; Path=/; SameSite=Lax; Max-Age=31536000";
    }
    if ((lang !== value || onChange) && document.startViewTransition &&
        window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      // Capture the translated DOM before the browser starts revealing it.
      return document.startViewTransition(() => flushSync(commit)).updateCallbackDone;
    }
    commit();
  }

  function t(en, hi, pa) {
    const translations = { hi, pa, "hi-Latn": hinglishUi[en] };
    return translations[lang] || en;
  }
  return (
    <Language.Provider value={{ lang, setLang, t }}>
      {children}
    </Language.Provider>
  );
}
export const useLanguage = () => useContext(Language);
