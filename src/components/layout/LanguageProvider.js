"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { portalLanguages } from "@/config/languages";
import { hinglishUi } from "@/locales/hinglish-ui";

const LanguageContext = createContext(null);

// Read the "language" cookie safely using plain string splitting.
function getSavedLanguage() {
  const cookies = document.cookie.split("; ");
  for (const entry of cookies) {
    if (entry.startsWith("language=")) {
      const code = entry.slice("language=".length);
      if (Object.hasOwn(portalLanguages, code)) {
        return code;
      }
    }
  }
  return null;
}

function saveLanguage(code) {
  document.cookie = `language=${code}; Path=/; SameSite=Lax; Max-Age=31536000`;
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("en");

  useEffect(() => {
    const saved = getSavedLanguage();
    if (saved) {
      setLangState(saved);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  function changeLanguage(value, onChange) {
    if (!Object.hasOwn(portalLanguages, value)) {
      return;
    }
    if (onChange) {
      onChange();
    }
    setLangState(value);
    saveLanguage(value);
  }

  function translate(en, hi, pa, language = lang) {
    if (language === "hi") {
      return hi;
    }
    if (language === "pa") {
      return pa;
    }
    if (language === "hi-Latn") {
      return hinglishUi[en] || en;
    }
    return en;
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang: changeLanguage, t: translate }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
