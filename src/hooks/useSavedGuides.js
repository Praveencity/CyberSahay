"use client";

import { useEffect, useState } from "react";
import { guides } from "../config/awareness/index.js";

const STORAGE_KEY = "cybersahay.saved-guides";
const SYNC_EVENT = "cybersahay-saved-guides-updated";

// In-memory fallback used only if browser localStorage is blocked.
let fallbackGuides = [];

function parseGuideList(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((slug) => typeof slug === "string" && Object.hasOwn(guides, slug));
  } catch {
    return [];
  }
}

function readSavedGuides() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parseGuideList(raw) : [];
  } catch {
    return fallbackGuides;
  }
}

function writeSavedGuides(list) {
  fallbackGuides = list;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Keep bookmarks in memory during this session when storage is unavailable.
  }
}

// Manage bookmarked awareness guides using standard React state and localStorage events.
export function useSavedGuides() {
  // Start with null so server-rendered HTML and the first client render match cleanly.
  const [savedGuides, setSavedGuides] = useState(null);

  useEffect(() => {
    setSavedGuides(readSavedGuides());

    function handleSameTabSync() {
      setSavedGuides(readSavedGuides());
    }

    function handleOtherTabSync(event) {
      if (event.key === STORAGE_KEY || event.key === null) {
        setSavedGuides(readSavedGuides());
      }
    }

    window.addEventListener(SYNC_EVENT, handleSameTabSync);
    window.addEventListener("storage", handleOtherTabSync);

    return () => {
      window.removeEventListener(SYNC_EVENT, handleSameTabSync);
      window.removeEventListener("storage", handleOtherTabSync);
    };
  }, []);

  return savedGuides;
}

export function toggleSavedGuide(slug) {
  if (typeof slug !== "string" || !Object.hasOwn(guides, slug)) {
    return;
  }

  const current = readSavedGuides();
  const next = current.includes(slug)
    ? current.filter((item) => item !== slug)
    : [...current, slug];

  writeSavedGuides(next);
  window.dispatchEvent(new Event(SYNC_EVENT));
}
