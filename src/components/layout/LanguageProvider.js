"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { portalLanguages } from "@/config/languages";
import { hinglishUi } from "@/locales/hinglish-ui";

const LanguageContext = createContext(null);

const FADE_OUT_MS = 125;
const FADE_IN_MS = 270;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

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

function applyRootPhase(phase) {
  if (typeof document === "undefined") return;
  if (phase === "idle") {
    delete document.documentElement.dataset.langPhase;
  } else {
    document.documentElement.dataset.langPhase = phase;
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("en");
  const [phase, setPhase] = useState("idle");

  const phaseRef = useRef("idle");
  const pendingActionRef = useRef(null);
  const timersRef = useRef({ out: null, finish: null });

  const clearTimers = useCallback(() => {
    if (timersRef.current.out) {
      window.clearTimeout(timersRef.current.out);
      timersRef.current.out = null;
    }
    if (timersRef.current.finish) {
      window.clearTimeout(timersRef.current.finish);
      timersRef.current.finish = null;
    }
  }, []);

  useEffect(() => {
    const saved = getSavedLanguage();
    if (saved) {
      setLangState(saved);
    }
    return () => {
      clearTimers();
      applyRootPhase("idle");
    };
  }, [clearTimers]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setTransitionPhase = useCallback((nextPhase) => {
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
    applyRootPhase(nextPhase);
  }, []);

  // Coordinate a subtle 125ms fade-out -> swap -> 270ms fade-in across translated content.
  // Rapid switches replace only the pending callback without restarting or stranding fade-out.
  const transition = useCallback(
    (applyChange) => {
      if (prefersReducedMotion()) {
        clearTimers();
        pendingActionRef.current = null;
        setTransitionPhase("idle");
        applyChange?.();
        return;
      }

      pendingActionRef.current = applyChange;

      if (phaseRef.current === "out") {
        return;
      }

      if (timersRef.current.finish) {
        window.clearTimeout(timersRef.current.finish);
        timersRef.current.finish = null;
      }

      setTransitionPhase("out");

      timersRef.current.out = window.setTimeout(() => {
        timersRef.current.out = null;
        const action = pendingActionRef.current;
        pendingActionRef.current = null;
        action?.();
        setTransitionPhase("in");

        timersRef.current.finish = window.setTimeout(() => {
          timersRef.current.finish = null;
          setTransitionPhase("idle");
        }, FADE_IN_MS);
      }, FADE_OUT_MS);
    },
    [clearTimers, setTransitionPhase],
  );

  function changeLanguage(value, onChange) {
    if (!Object.hasOwn(portalLanguages, value)) {
      return;
    }
    // Persist the cookie immediately so links/redirects that navigate right away keep the selection.
    saveLanguage(value);
    if (value === lang && phaseRef.current === "idle" && !pendingActionRef.current) {
      onChange?.();
      return;
    }
    transition(() => {
      onChange?.();
      setLangState(value);
    });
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
    <LanguageContext.Provider value={{ lang, phase, setLang: changeLanguage, t: translate, transition }}>
      {children}
    </LanguageContext.Provider>
  );
}

// Scoped transition helper for independent selectors (e.g., Complaint Assistant conversation language).
export function useScopedLanguageTransition() {
  const [phase, setPhase] = useState("idle");
  const phaseRef = useRef("idle");
  const pendingRef = useRef(null);
  const timersRef = useRef({ out: null, finish: null });

  const clearTimers = useCallback(() => {
    if (timersRef.current.out) {
      window.clearTimeout(timersRef.current.out);
      timersRef.current.out = null;
    }
    if (timersRef.current.finish) {
      window.clearTimeout(timersRef.current.finish);
      timersRef.current.finish = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const runScopedTransition = useCallback(
    async (applyChange) => {
      if (prefersReducedMotion()) {
        clearTimers();
        pendingRef.current = null;
        phaseRef.current = "idle";
        setPhase("idle");
        await applyChange?.();
        return;
      }

      pendingRef.current = applyChange;
      if (phaseRef.current === "out") return;

      if (timersRef.current.finish) {
        window.clearTimeout(timersRef.current.finish);
        timersRef.current.finish = null;
      }

      phaseRef.current = "out";
      setPhase("out");

      timersRef.current.out = window.setTimeout(async () => {
        timersRef.current.out = null;
        const action = pendingRef.current;
        pendingRef.current = null;
        try {
          await action?.();
        } finally {
          phaseRef.current = "in";
          setPhase("in");
          timersRef.current.finish = window.setTimeout(() => {
            timersRef.current.finish = null;
            phaseRef.current = "idle";
            setPhase("idle");
          }, FADE_IN_MS);
        }
      }, FADE_OUT_MS);
    },
    [clearTimers],
  );

  return { scopedPhase: phase, runScopedTransition };
}

export function useLanguage() {
  return useContext(LanguageContext);
}
