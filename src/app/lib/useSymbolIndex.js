"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "nepse.symbolIndex.v1";

// Shared across picker instances in one tab. The index is public market data.
let memory = null;
let inflight = null;

const EMPTY = { symbols: [], suggested: [], error: "", loading: true };

export function useSymbolIndex() {
  const [state, setState] = useState(memory || EMPTY);

  useEffect(() => {
    let active = true;

    if (memory) {
      setState({ ...memory, loading: false });
      return () => {
        active = false;
      };
    }

    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed?.symbols) && parsed.symbols.length) {
          memory = parsed;
          setState({ ...parsed, loading: false });
          return () => {
            active = false;
          };
        }
      }
    } catch {
      // Storage is an optimization only.
    }

    if (!inflight) {
      inflight = fetch("/api/symbols")
        .then(async (response) => {
          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            throw new Error(data.error || "Could not load symbols.");
          }
          const value = {
            symbols: data.symbols || [],
            suggested: data.suggested || [],
            error: data.error || "",
          };
          if (!value.symbols.length) {
            throw new Error(value.error || "Could not load symbols.");
          }
          return value;
        })
        .then((value) => {
          memory = value;
          try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
          } catch {
            // Ignore quota/privacy errors.
          }
          return value;
        })
        .finally(() => {
          inflight = null;
        });
    }

    inflight
      .then((value) => {
        if (active) setState({ ...value, loading: false });
      })
      .catch((error) => {
        if (active) {
          setState({
            symbols: [],
            suggested: [],
            error: error.message || "Could not load symbols.",
            loading: false,
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}
