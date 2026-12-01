"use client";

import { useSyncExternalStore } from "react";
import { guides } from "../config/awareness/index.js";

const storageKey = "cybersahay.saved-guides";
let memory = "[]";
let useMemory = false;

function read() {
  if (useMemory) return memory;
  try {
    return localStorage.getItem(storageKey) ?? "[]";
  } catch {
    return memory;
  }
}

function readServer() {
  return null;
}

function subscribe(update) {
  function sync(event) {
    if (event.key === storageKey || event.key === null) update();
  }
  // The custom event updates this tab. The storage event updates other tabs.
  window.addEventListener(storageKey, update);
  window.addEventListener("storage", sync);
  return () => {
    window.removeEventListener(storageKey, update);
    window.removeEventListener("storage", sync);
  };
}

function parse(snapshot) {
  try {
    const saved = JSON.parse(snapshot);
    if (!Array.isArray(saved)) return [];
    return saved.filter((slug) => typeof slug === "string" && Object.hasOwn(guides, slug));
  } catch {
    // Ignore data from an invalid or older browser entry.
  }
  return [];
}

export function useSavedGuides() {
  const snapshot = useSyncExternalStore(subscribe, read, readServer);
  return snapshot === null ? null : parse(snapshot);
}

export function toggleSavedGuide(slug) {
  const saved = new Set(parse(read()));
  if (saved.has(slug)) saved.delete(slug);
  else saved.add(slug);
  memory = JSON.stringify([...saved]);
  try {
    localStorage.setItem(storageKey, memory);
  } catch {
    useMemory = true;
    // Keep bookmarks available for the current visit if storage is blocked.
  }
  window.dispatchEvent(new Event(storageKey));
}
