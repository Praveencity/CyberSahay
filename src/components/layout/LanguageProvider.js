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
  if (typeof document === "undefined") {
    return;
  }
  if (phase === "idle") {
    delete document.documentElement.dataset.langPhase;
  } else {
    document.documentElement.dataset.langPhase = phase;
  }
}

// Shared transition coordinator: 125ms fade-out -> applyChange -> 270ms fade-in.
// Rapid switches replace only the pending callback without stranding fade-out.
function useFadePhaseTransition(onPhaseChange) {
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

  const updatePhase = useCallback(
    (nextPhase) => {
      phaseRef.current = nextPhase;
      setPhase(nextPhase);
      onPhaseChange?.(nextPhase);
    },
    [onPhaseChange]
  );

  useEffect(() => {
    return () => {
      clearTimers();
      onPhaseChange?.("idle");
    };
  }, [clearTimers, onPhaseChange]);

  const runTransition = useCallback(
    async (applyChange) => {
      if (prefersReducedMotion()) {
        clearTimers();
        pendingActionRef.current = null;
        updatePhase("idle");
        await applyChange?.();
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

      updatePhase("out");

      timersRef.current.out = window.setTimeout(async () => {
        timersRef.current.out = null;
        const action = pendingActionRef.current;
        pendingActionRef.current = null;
        try {
          await action?.();
        } finally {
          updatePhase("in");
          timersRef.current.finish = window.setTimeout(() => {
            timersRef.current.finish = null;
            updatePhase("idle");
          }, FADE_IN_MS);
        }
      }, FADE_OUT_MS);
    },
    [clearTimers, updatePhase]
  );

  return {
    phase,
    phaseRef,
    pendingActionRef,
    runTransition,
  };
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("en");
  const { phase, phaseRef, pendingActionRef, runTransition } =
    useFadePhaseTransition(applyRootPhase);

  // Read the browser cookie after mounting so the first render can also run on the server.
  useEffect(() => {
    const saved = getSavedLanguage();
    if (saved) {
      setLangState(saved);
    }
  }, []);

  useEffect(() => {
    // Expose the active language to screen readers and other browser tools.
    document.documentElement.lang = lang;
  }, [lang]);

  function changeLanguage(value, onChange) {
    if (!Object.hasOwn(portalLanguages, value)) {
      return;
    }

    // Persist the cookie immediately so links/redirects that navigate right away keep the selection.
    saveLanguage(value);

    const isAlreadyIdle =
      value === lang && phaseRef.current === "idle" && !pendingActionRef.current;
    if (isAlreadyIdle) {
      onChange?.();
      return;
    }

    runTransition(() => {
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
    <LanguageContext.Provider
      value={{
        lang,
        phase,
        setLang: changeLanguage,
        t: translate,
        transition: runTransition,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

// Scoped transition helper for independent selectors (e.g., Complaint Assistant conversation language).
export function useScopedLanguageTransition() {
  const { phase, runTransition } = useFadePhaseTransition();
  return {
    scopedPhase: phase,
    runScopedTransition: runTransition,
  };
}

export function useLanguage() {
  return useContext(LanguageContext);
}
