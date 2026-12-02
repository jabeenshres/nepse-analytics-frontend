"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  FiAlertTriangle,
  FiBarChart2,
  FiInfo,
  FiLink,
  FiRefreshCw,
} from "react-icons/fi";
import SymbolCombobox from "@/components/SymbolPicker/SymbolCombobox";
import DatePresets from "@/components/DatePresets/DatePresets";
import Pagination from "@/components/Pagination/pagination";

const RECENT_KEY = "nepse.floorsheet.recent";

const formatNumber = (value) => {
  if (value === null || value === undefined) return "—";
  return Number(value).toLocaleString("en-NP");
};

const formatAmount = (value) => {
  if (value === null || value === undefined) return "—";
  return Number(value).toLocaleString("en-NP", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

function SymbolChips({ title, items, meta, onSelect }) {
  if (!items?.length) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)] mb-2">
        {title}
      </p>
      <div className="flex flex-wrap gap-2">
        {items.map((symbol) => (
          <button
            key={symbol}
            type="button"
            onClick={() => onSelect(symbol)}
            className="px-3 py-1.5 rounded-lg text-sm border border-[var(--border-color)] bg-[var(--background-secondary)] hover:border-[var(--color-accent)] text-left"
          >
            <span className="font-semibold number-mono">{symbol}</span>
            {meta?.get(symbol) && (
              <span className="ml-2 text-xs text-[var(--foreground-muted)]">
                {meta.get(symbol).security_name}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function FloorsheetClient({
  data,
  error,
  symbols = [],
  suggested = [],
  indexError = "",
  initialSymbol,
  initialPreset = "today",
  initialStartDate = "",
  initialEndDate = "",
  initialPage = 1,
  initialPageSize = 100,
  pageSizes = [50, 100, 250, 500],
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [preset, setPreset] = useState(initialPreset);
  const [showCustom, setShowCustom] = useState(initialPreset === "custom");
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [recents, setRecents] = useState([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPreset(initialPreset);
    if (initialPreset !== "custom") setShowCustom(false);
  }, [initialPreset]);

  const symbolMeta = useMemo(
    () => new Map(symbols.map((item) => [item.symbol, item])),
    [symbols]
  );

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      if (Array.isArray(stored)) setRecents(stored.slice(0, 6));
    } catch {
      setRecents([]);
    }
  }, []);

  useEffect(() => {
    if (!data?.symbol) return;
    setRecents((previous) => {
      const next = [data.symbol, ...previous.filter((s) => s !== data.symbol)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // Recent symbols are a nicety.
      }
      return next;
    });
  }, [data?.symbol]);

  const buildQuery = (overrides = {}) => {
    const symbol = overrides.symbol !== undefined ? overrides.symbol : initialSymbol;
    const nextPreset = overrides.preset !== undefined ? overrides.preset : preset;
    const nextStart =
      overrides.startDate !== undefined ? overrides.startDate : startDate;
    const nextEnd = overrides.endDate !== undefined ? overrides.endDate : endDate;
    const nextPage = overrides.page !== undefined ? overrides.page : initialPage;
    const nextSize =
      overrides.pageSize !== undefined ? overrides.pageSize : initialPageSize;

    const params = new URLSearchParams();
    if (symbol) params.set("symbol", symbol);
    if (nextPreset) params.set("preset", nextPreset);
    if (nextPreset === "custom") {
      if (nextStart) params.set("start_date", nextStart);
      if (nextEnd) params.set("end_date", nextEnd);
    }
    params.set("page", String(nextPage));
    params.set("page_size", String(nextSize));
    return params.toString();
  };

  const push = (overrides = {}) => {
    startTransition(() => {
      router.push(`/Floorsheet?${buildQuery(overrides)}`);
    });
  };

  const selectSymbol = (symbol) => {
    const nextPreset =
      preset === "custom" && startDate && endDate ? "custom" : preset === "custom" ? "today" : preset;
    push({ symbol, preset: nextPreset, page: 1 });
  };

  const selectPreset = (value) => {
    if (!initialSymbol) {
      setPreset(value);
      return;
    }
    setPreset(value);
    setShowCustom(value === "custom");
    if (value !== "custom") {
      push({ preset: value, startDate: "", endDate: "", page: 1 });
    }
  };

  const applyCustom = () => {
    if (!startDate || !endDate) return;
    setPreset("custom");
    setShowCustom(true);
    push({ preset: "custom", startDate, endDate, page: 1 });
  };

  const resetAll = () => {
    startTransition(() => router.push("/Floorsheet"));
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const activePreset = preset;
  const rangeLabel = data?.date_range
    ? `${data.date_range.start} → ${data.date_range.end}${
        data.preset_label ? ` · ${data.preset_label}` : ""
      }`
    : "";

  const recentChips = recents.filter((symbol) => symbolMeta.has(symbol));
  const suggestedChips = suggested.filter((symbol) => symbolMeta.has(symbol));

  const summary = data?.summary;
  const startRow = data?.count
    ? (data.page - 1) * data.page_size + 1
    : 0;
  const endRow = data?.count
    ? Math.min(data.page * data.page_size, data.count)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-1 flex items-center gap-2">
            <FiBarChart2 className="w-7 h-7" />
            Floorsheet
          </h1>
          <p className="text-[var(--foreground-muted)]">
            Day-wise NEPSE transactions for a stock
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyLink}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <FiLink className="w-4 h-4" />
            {copied ? "Copied" : "Copy link"}
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <FiRefreshCw className="w-4 h-4" />
            Reset
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="card p-4 space-y-4">
        <div className="flex flex-wrap gap-3 items-center">
          <SymbolCombobox
            symbols={symbols}
            suggested={suggested}
            value={initialSymbol}
            onSelect={selectSymbol}
            autoFocus={!initialSymbol}
            indexError={indexError}
          />
          {initialSymbol && (
            <button
              type="button"
              onClick={resetAll}
              className="btn-secondary"
            >
              Clear
            </button>
          )}
        </div>

        <DatePresets
          preset={activePreset}
          disabled={!initialSymbol}
          showCustom={showCustom}
          startDate={startDate}
          endDate={endDate}
          rangeLabel={rangeLabel}
          onSelectPreset={selectPreset}
          onToggleCustom={() => {
            setShowCustom(true);
            setPreset("custom");
          }}
          onStartChange={setStartDate}
          onEndChange={setEndDate}
          onApplyCustom={applyCustom}
        />

        <div className="flex flex-wrap gap-4 items-end">
          <div className="min-w-[130px]">
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)] mb-1">
              Rows per page
            </label>
            <select
              value={initialPageSize}
              onChange={(e) => push({ pageSize: e.target.value, page: 1 })}
              className="input-field"
            >
              {pageSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {!initialSymbol && (
        <div className="card p-8 space-y-6">
          <div className="flex items-start gap-3">
            <FiBarChart2 className="w-6 h-6 mt-0.5 text-[var(--foreground-muted)]" />
            <div>
              <h2 className="text-lg font-semibold">Pick a stock to begin</h2>
              <p className="text-sm text-[var(--foreground-secondary)]">
                Choose a symbol to see its day-wise floorsheet transactions.
                Suggestions filter instantly — nothing is queried until you pick
                a stock.
              </p>
            </div>
          </div>
          <SymbolChips
            title="Recent"
            items={recentChips}
            meta={symbolMeta}
            onSelect={selectSymbol}
          />
          <SymbolChips
            title="Most active on the latest session"
            items={suggestedChips}
            meta={symbolMeta}
            onSelect={selectSymbol}
          />
        </div>
      )}

      {error && (
        <div
          className="card p-4 flex items-start gap-3"
          style={{
            borderColor: "var(--color-danger)",
            background: "var(--color-danger-bg)",
          }}
        >
          <FiAlertTriangle
            className="w-5 h-5 mt-0.5 shrink-0"
            style={{ color: "var(--color-danger)" }}
          />
          <div>
            <p className="font-semibold" style={{ color: "var(--color-danger)" }}>
              Could not load floorsheet data
            </p>
            <p className="text-sm text-[var(--foreground-secondary)]">{error}</p>
          </div>
        </div>
      )}

      {data?.message && (
        <div className="card p-6 flex items-start gap-3">
          <FiInfo className="w-5 h-5 mt-0.5 shrink-0 text-[var(--foreground-secondary)]" />
          <div>
            <p className="font-semibold">{data.symbol}</p>
            <p className="text-sm text-[var(--foreground-secondary)]">{data.message}</p>
          </div>
        </div>
      )}

      {data && !data.message && (
        <div className={isPending ? "space-y-6 opacity-60" : "space-y-6"}>
          <div className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FiBarChart2 className="w-5 h-5" />
                <span className="font-semibold">
                  {data.symbol} · {data.security_name}
                </span>
              </div>
              <span className="text-sm number-mono text-[var(--foreground-secondary)]">
                {data.date_range.start} → {data.date_range.end}
                {data.preset_label ? ` · ${data.preset_label}` : ""}
              </span>
            </div>
          </div>

          {summary && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="stat-card">
                <p className="stat-label">Trades</p>
                <p className="stat-value number-mono">
                  {formatNumber(summary.transaction_count)}
                </p>
              </div>
              <div className="stat-card">
                <p className="stat-label">Quantity</p>
                <p className="stat-value number-mono">
                  {formatNumber(summary.total_quantity)}
                </p>
              </div>
              <div className="stat-card">
                <p className="stat-label">Amount</p>
                <p className="stat-value number-mono">
                  Rs. {formatAmount(summary.total_amount)}
                </p>
              </div>
              <div className="stat-card">
                <p className="stat-label">Average Rate</p>
                <p className="stat-value number-mono">
                  {formatAmount(summary.avg_rate)}
                </p>
              </div>
            </div>
          )}

          <div className="card p-0 overflow-hidden">
            <div className="px-6 pt-6 pb-4 flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-lg font-semibold">Transactions</h2>
              <span className="text-sm text-[var(--foreground-secondary)]">
                Showing {startRow}–{endRow} of {formatNumber(data.count)}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="table-modern">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th className="text-right">Txn #</th>
                    <th className="text-right">Buyer</th>
                    <th className="text-right">Seller</th>
                    <th className="text-right">Quantity</th>
                    <th className="text-right">Rate</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data.transactions.map((row) => (
                    <tr key={`${row.transaction_date}-${row.transaction_no}`}>
                      <td className="number-mono">{row.transaction_date}</td>
                      <td className="text-right number-mono">{row.transaction_no}</td>
                      <td className="text-right number-mono">{row.buyer_broker}</td>
                      <td className="text-right number-mono">
                        {row.seller_broker}
                        {row.buyer_broker === row.seller_broker && (
                          <span className="ml-2 badge-loss text-[10px] uppercase">
                            Self
                          </span>
                        )}
                      </td>
                      <td className="text-right number-mono">
                        {formatNumber(row.quantity)}
                      </td>
                      <td className="text-right number-mono">
                        {formatAmount(row.rate)}
                      </td>
                      <td className="text-right number-mono">
                        {formatAmount(row.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {data.transactions.length === 0 && (
              <p className="px-6 py-8 text-center text-[var(--foreground-muted)]">
                No transactions matched this range.
              </p>
            )}
          </div>

          <Pagination currentPage={data.page} totalPages={data.total_pages} />
        </div>
      )}
    </div>
  );
}
