"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FiSearch, FiX } from "react-icons/fi";

const TYPE_LABELS = {
  stock: "Stock",
  mutual_fund: "Mutual fund",
  debenture: "Debenture",
  promoter_share: "Promoter",
  preferred_stock: "Preferred",
};

function rank(item, query) {
  const symbol = item.symbol.toLowerCase();
  const name = (item.security_name || "").toLowerCase();
  if (symbol === query) return 0;
  if (symbol.startsWith(query)) return 1;
  if (symbol.includes(query)) return 2;
  if (name.startsWith(query)) return 3;
  if (name.includes(query)) return 4;
  return 99;
}

/**
 * Symbol picker backed by an in-memory index.
 *
 * The parent passes the full symbol list, so filtering happens locally and
 * typing never triggers a network request.
 */
export default function SymbolCombobox({
  symbols = [],
  suggested = [],
  value = "",
  onSelect,
  autoFocus = false,
  disabled = false,
  loading = false,
  indexError = "",
}) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [includeAllTypes, setIncludeAllTypes] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setQuery(value || "");
  }, [value]);

  useEffect(() => {
    function handleClick(event) {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const bySymbol = useMemo(() => {
    const map = new Map();
    for (const item of symbols) map.set(item.symbol, item);
    return map;
  }, [symbols]);

  const results = useMemo(() => {
    const pool = includeAllTypes
      ? symbols
      : symbols.filter((item) => item.stock_type === "stock");

    const q = query.trim().toLowerCase();

    if (!q) {
      const preferred = suggested
        .map((symbol) => bySymbol.get(symbol))
        .filter(Boolean)
        .slice(0, 8);
      if (preferred.length) return preferred;

      // Never show an empty dropdown when the index is available: the API's
      // "suggested" list depends on scrape freshness, the index does not.
      return pool.slice(0, 8);
    }

    return pool
      .filter(
        (item) =>
          item.symbol.toLowerCase().includes(q) ||
          (item.security_name || "").toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const diff = rank(a, q) - rank(b, q);
        return diff !== 0 ? diff : a.symbol.localeCompare(b.symbol);
      })
      .slice(0, 8);
  }, [symbols, suggested, bySymbol, query, includeAllTypes]);

  const select = (item) => {
    setQuery(item.symbol);
    setOpen(false);
    onSelect?.(item.symbol);
    inputRef.current?.blur();
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) =>
        results.length ? (index + 1) % results.length : 0
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) =>
        results.length ? (index - 1 + results.length) % results.length : 0
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (open && results[activeIndex]) {
        select(results[activeIndex]);
        return;
      }
      const typed = query.trim().toUpperCase();
      const exact = bySymbol.get(typed);
      if (exact) {
        select(exact);
      } else if (typed) {
        // Fallback for a direct symbol entry when the index is unavailable or
        // the suggestion list has not matched yet.
        onSelect?.(typed);
        setOpen(false);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  const clear = () => {
    setQuery("");
    setOpen(true);
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative flex-1 min-w-[240px]">
      <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls="symbol-options"
        aria-autocomplete="list"
        aria-busy={loading}
        autoComplete="off"
        autoFocus={autoFocus}
        disabled={disabled}
        placeholder={
          loading ? "Loading symbols…" : "Search by symbol or company name…"
        }
        className="input-field pl-10 pr-9 uppercase"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value.toUpperCase());
          setActiveIndex(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
      />

      {query && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
        >
          <FiX className="w-4 h-4" />
        </button>
      )}

      {open && !disabled && (
        <div className="absolute z-30 mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--background-secondary)] shadow-lg overflow-hidden">
          <ul id="symbol-options" role="listbox" className="max-h-72 overflow-y-auto">
            {loading && (
              <li className="px-4 py-3 text-sm text-muted">
                Loading symbols…
              </li>
            )}

            {indexError && !loading && (
              <li
                className="px-4 py-2 text-xs"
                style={{ color: "var(--color-warning)" }}
              >
                {indexError}
              </li>
            )}

            {!loading && results.length === 0 && (
              <li className="px-4 py-3 text-sm text-[var(--foreground-muted)]">
                {query.trim() ? (
                  <button
                    type="button"
                    className="text-left hover:text-[var(--foreground)]"
                    onClick={() => {
                      onSelect?.(query.trim().toUpperCase());
                      setOpen(false);
                    }}
                  >
                    No match. Load <span className="font-semibold">{query.trim().toUpperCase()}</span> anyway.
                  </button>
                ) : (
                  "Start typing a symbol or company name…"
                )}
              </li>
            )}

            {results.map((item, index) => (
              <li
                key={item.symbol}
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(item)}
                className={`px-4 py-2 cursor-pointer flex items-center justify-between gap-3 ${
                  index === activeIndex
                    ? "bg-[var(--background-tertiary)]"
                    : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm">{item.symbol}</p>
                  <p className="text-xs text-[var(--foreground-muted)] truncate">
                    {item.security_name}
                  </p>
                </div>
                <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-[var(--background-tertiary)] text-[var(--foreground-secondary)] shrink-0">
                  {TYPE_LABELS[item.stock_type] || item.stock_type}
                </span>
              </li>
            ))}
          </ul>

          <label className="flex items-center gap-2 px-4 py-2 border-t border-[var(--border-color)] text-xs text-[var(--foreground-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={includeAllTypes}
              onChange={(event) => {
                setIncludeAllTypes(event.target.checked);
                setActiveIndex(0);
              }}
              className="w-3.5 h-3.5"
            />
            Include mutual funds, debentures and promoter shares
          </label>
        </div>
      )}
    </div>
  );
}
