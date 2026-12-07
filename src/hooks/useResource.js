"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

// Load JSON data for a page and provide reload/setData helpers.
export function useResource(url, { timeoutMs } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!url) {
      setData(null);
      setError("");
      return;
    }

    let active = true;
    setData(null);
    setError("");

    async function load() {
      try {
        const value = await api(url, "GET", undefined, { timeoutMs });
        if (active) {
          setData(value);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [url, revision, timeoutMs]);

  const reload = useCallback(() => {
    setRevision((count) => count + 1);
  }, []);

  return { data, setData, error, reload };
}
