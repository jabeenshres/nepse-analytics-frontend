"use client";
import {
  useState,
  useEffect,
  useMemo,
  useTransition,
  Fragment,
} from "react";
import { useRouter } from "next/navigation";
import {
  FiSearch,
  FiX,
  FiAlertTriangle,
  FiInfo,
  FiTrendingUp,
  FiTrendingDown,
  FiBarChart2,
  FiChevronDown,
  FiChevronUp,
  FiUsers,
  FiDownload,
  FiLink,
  FiRefreshCw,
} from "react-icons/fi";
import dynamic from "next/dynamic";
import SymbolCombobox from "@/components/SymbolPicker/SymbolCombobox";
import DatePresets from "@/components/DatePresets/DatePresets";

const BrokerBarChart = dynamic(
  () => import("../../components/BrokerBarChart/brokerBarChart"),
  { ssr: false, loading: () => <div className="skeleton h-80 w-full" /> }
);

const SORT_OPTIONS = [
  { value: "net", label: "Net quantity" },
  { value: "bought", label: "Quantity bought" },
  { value: "sold", label: "Quantity sold" },
  { value: "broker", label: "Broker number" },
];

const LIMIT_OPTIONS = ["15", "25", "50", "100"];
const RECENT_KEY = "nepse.brokerHoldings.recent";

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

const formatSigned = (value) => {
  if (value === null || value === undefined) return "—";
  const n = Number(value);
  return `${n > 0 ? "+" : ""}${n.toLocaleString("en-NP")}`;
};

const COLUMNS = [
  { key: "broker", label: "Broker", align: "left", sortValue: (b) => b.broker },
  { key: "bought_qty", label: "Bought Qty", align: "right", sortValue: (b) => b.bought_qty },
  { key: "sold_qty", label: "Sold Qty", align: "right", sortValue: (b) => b.sold_qty },
  {
    key: "net_qty",
    label: "Net Qty",
    align: "right",
    hint: "Net activity inside the selected range only.",
    sortValue: (b) => Math.abs(b.net_qty),
  },
  {
    key: "estimated_holding_qty",
    label: "Est. Holding*",
    align: "right",
    hint:
      "Cumulative net position as of the range end date. Includes all prior " +
      "history, so on a single-day range it still reflects earlier days.",
    sortValue: (b) =>
      b.estimated_holding_qty === null ? -1 : Math.abs(b.estimated_holding_qty),
  },
  { key: "share_pct", label: "Share", align: "right", sortValue: (b) => b.share_pct },
  { key: "position", label: "Position", align: "left", sortValue: (b) => b.net_qty },
];

const RELIABILITY_STYLE = {
  full: { className: "signal-buy", label: "Estimate reliable" },
  partial: { className: "alert-watch", label: "Estimate partial" },
  none: { className: "signal-hold", label: "Not available" },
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

export default function BrokerHoldingsClient({
  data,
  error,
  symbols = [],
  suggested = [],
  indexError = "",
  initialSymbol,
  initialPreset = "latest_30",
  initialStartDate = "",
  initialEndDate = "",
  initialSortBy = "net",
  initialMinNetQty = "0",
  initialExcludeSelfTrades = true,
  initialLimit = "50",
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [preset, setPreset] = useState(initialPreset);
  const [showCustom, setShowCustom] = useState(initialPreset === "custom");

  // Keep the highlighted preset in sync with the URL after a server navigation.
  useEffect(() => {
    setPreset(initialPreset);
    if (initialPreset !== "custom") setShowCustom(false);
  }, [initialPreset]);
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [sortKey, setSortKey] = useState("net_qty");
  const [sortDirection, setSortDirection] = useState("desc");
  const [expandedBroker, setExpandedBroker] = useState(null);
  const [recents, setRecents] = useState([]);
  const [copied, setCopied] = useState(false);

  const symbolMeta = useMemo(
    () => new Map(symbols.map((item) => [item.symbol, item])),
    [symbols]
  );

  const activePreset = preset;
  const rangeLabel = data?.date_range
    ? `${data.date_range.start} → ${data.date_range.end}${
        data.preset_label ? ` · ${data.preset_label}` : ""
      }`
    : "";

  // Load / persist recent symbols (client-only).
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
        // localStorage may be blocked; recents are a nicety.
      }
      return next;
    });
  }, [data?.symbol]);

  const buildQuery = (overrides = {}) => {
    const symbol = overrides.symbol !== undefined ? overrides.symbol : initialSymbol;
    const nextPreset = overrides.preset !== undefined ? overrides.preset : activePreset;
    const nextStart =
      overrides.startDate !== undefined ? overrides.startDate : startDate;
    const nextEnd = overrides.endDate !== undefined ? overrides.endDate : endDate;

    const params = new URLSearchParams();
    if (symbol) params.set("symbol", symbol);
    if (nextPreset) params.set("preset", nextPreset);

    if (nextPreset === "custom") {
      if (nextStart) params.set("start_date", nextStart);
      if (nextEnd) params.set("end_date", nextEnd);
    }

    params.set(
      "sort_by",
      overrides.sortBy !== undefined ? overrides.sortBy : initialSortBy
    );
    params.set(
      "min_net_qty",
      overrides.minNetQty !== undefined ? overrides.minNetQty : initialMinNetQty
    );
    params.set(
      "exclude_self_trades",
      overrides.excludeSelfTrades !== undefined
        ? overrides.excludeSelfTrades
        : String(initialExcludeSelfTrades)
    );
    params.set(
      "limit",
      overrides.limit !== undefined ? overrides.limit : initialLimit
    );

    return params.toString();
  };

  const push = (overrides = {}) => {
    startTransition(() => {
      router.push(`/BrokerHoldings?${buildQuery(overrides)}`);
    });
  };

  const selectSymbol = (symbol) => {
    const nextPreset =
      activePreset === "custom"
        ? startDate && endDate
          ? "custom"
          : "latest_30"
        : activePreset;
    push({ symbol, preset: nextPreset });
  };

  const selectPreset = (value) => {
    if (!initialSymbol) {
      setPreset(value);
      return;
    }
    setPreset(value);
    setShowCustom(value === "custom");
    if (value !== "custom") {
      push({ preset: value, startDate: "", endDate: "" });
    }
  };

  const applyCustom = () => {
    if (!startDate || !endDate) return;
    setPreset("custom");
    setShowCustom(true);
    push({ preset: "custom", startDate, endDate });
  };

  const resetAll = () => {
    startTransition(() => router.push("/BrokerHoldings"));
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

  const sortedBrokers = useMemo(() => {
    const rows = [...(data?.brokers || [])];
    const column = COLUMNS.find((c) => c.key === sortKey);
    if (!column) return rows;
    const sign = sortDirection === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      const av = column.sortValue(a);
      const bv = column.sortValue(b);
      if (av === bv) return a.broker - b.broker;
      return av > bv ? sign : -sign;
    });
    return rows;
  }, [data, sortKey, sortDirection]);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("desc");
    }
  };

  const exportCsv = () => {
    if (!data || !sortedBrokers.length) return;
    const header = [
      "Broker",
      "Bought Qty",
      "Bought Amount",
      "Sold Qty",
      "Sold Amount",
      "Net Qty",
      "Est. Holding",
      "Share %",
      "Position",
    ];
    const rows = sortedBrokers.map((b) => [
      b.broker,
      b.bought_qty,
      b.bought_amount,
      b.sold_qty,
      b.sold_amount,
      b.net_qty,
      b.estimated_holding_qty,
      b.share_pct,
      b.position,
    ]);
    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `broker-holdings-${data.symbol}-${data.date_range.start}-${data.date_range.end}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const summary = data?.summary;
  const coverage = data?.coverage;
  const baseline = data?.baseline;
  const price = data?.price_context;
  const reliability =
    RELIABILITY_STYLE[baseline?.reliability] || RELIABILITY_STYLE.none;
  const truncated = summary && summary.brokers_matched > summary.brokers_reported;

  const recentChips = recents.filter((symbol) => symbolMeta.has(symbol));
  const suggestedChips = suggested.filter((symbol) => symbolMeta.has(symbol));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-1 flex items-center gap-2">
            <FiUsers className="w-7 h-7" />
            Broker Holdings
          </h1>
          <p className="text-[var(--foreground-muted)]">
            Per-broker bought, sold and net activity from the NEPSE floorsheet
          </p>
        </div>

        <div className="flex items-center gap-2">
          {data && !data.message && (
            <span className={reliability.className}>{reliability.label}</span>
          )}
          <button
            type="button"
            onClick={copyLink}
            className="btn-secondary flex items-center gap-2 text-sm"
            title="Copy a link to this view"
          >
            <FiLink className="w-4 h-4" />
            {copied ? "Copied" : "Copy link"}
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="btn-secondary flex items-center gap-2 text-sm"
            title="Clear all filters"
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
              className="btn-secondary flex items-center gap-2"
            >
              <FiX className="w-4 h-4" />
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
          <div className="min-w-[170px]">
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)] mb-1">
              Sort By
            </label>
            <select
              value={initialSortBy}
              onChange={(e) => push({ sortBy: e.target.value })}
              aria-label="Sort brokers by"
              className="input-field"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-[140px]">
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)] mb-1">
              Min Net Qty
            </label>
            <input
              type="number"
              min="0"
              step="100"
              value={initialMinNetQty}
              onChange={(e) => push({ minNetQty: e.target.value || "0" })}
              aria-label="Minimum absolute net quantity"
              className="input-field number-mono"
            />
          </div>

          <div className="min-w-[110px]">
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)] mb-1">
              Show
            </label>
            <select
              value={initialLimit}
              onChange={(e) => push({ limit: e.target.value })}
              aria-label="Maximum brokers"
              className="input-field"
            >
              {LIMIT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  Top {opt}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--foreground-secondary)] cursor-pointer pb-2">
            <input
              type="checkbox"
              checked={initialExcludeSelfTrades}
              onChange={(e) =>
                push({ excludeSelfTrades: e.target.checked ? "true" : "false" })
              }
              className="w-4 h-4"
            />
            Exclude self-trades
          </label>
        </div>
      </div>

      {/* Empty state: no API call until a symbol is chosen. */}
      {!initialSymbol && (
        <div className="card p-8 space-y-6">
          <div className="flex items-start gap-3">
            <FiSearch className="w-6 h-6 mt-0.5 text-[var(--foreground-muted)]" />
            <div>
              <h2 className="text-lg font-semibold">Pick a stock to begin</h2>
              <p className="text-sm text-[var(--foreground-secondary)]">
                Type a symbol or company name above. Suggestions filter instantly —
                nothing is queried until you pick a stock.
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
              Could not load broker holdings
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
        <div className={isPending ? "space-y-6 opacity-60 transition-opacity" : "space-y-6"}>
          {/* Price strip */}
          {price && (
            <div className="card p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-2xl font-bold number-mono">
                    Rs. {formatAmount(price.close)}
                  </span>
                  {price.change !== null && (
                    <span
                      className={`text-sm font-semibold number-mono ${
                        price.change >= 0 ? "price-up" : "price-down"
                      }`}
                    >
                      {formatSigned(price.change)}
                      {price.change_pct !== null ? ` (${price.change_pct}%)` : ""}
                    </span>
                  )}
                  {price.stale && (
                    <span className="alert-watch">Price as of {price.as_of}</span>
                  )}
                </div>
                <span className="text-xs text-[var(--foreground-muted)] number-mono">
                  Price data: {price.as_of}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-4 text-sm">
                <div>
                  <p className="text-[var(--foreground-muted)]">Open</p>
                  <p className="number-mono">{formatAmount(price.open)}</p>
                </div>
                <div>
                  <p className="text-[var(--foreground-muted)]">High</p>
                  <p className="number-mono">{formatAmount(price.high)}</p>
                </div>
                <div>
                  <p className="text-[var(--foreground-muted)]">Low</p>
                  <p className="number-mono">{formatAmount(price.low)}</p>
                </div>
                <div>
                  <p className="text-[var(--foreground-muted)]">Volume</p>
                  <p className="number-mono">{formatNumber(price.volume)}</p>
                </div>
                <div>
                  <p className="text-[var(--foreground-muted)]">Range return</p>
                  <p
                    className={`number-mono font-semibold ${
                      (price.range?.return_pct || 0) >= 0 ? "price-up" : "price-down"
                    }`}
                  >
                    {price.range?.return_pct !== null && price.range?.return_pct !== undefined
                      ? `${price.range.return_pct}%`
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[var(--foreground-muted)]">52-week</p>
                  <p className="number-mono">
                    {formatAmount(price.week52_low)} – {formatAmount(price.week52_high)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Coverage + reliability banner */}
          <div
            className="card p-4"
            style={{
              borderColor:
                coverage.coverage_pct < 100
                  ? "var(--color-warning)"
                  : "var(--color-success)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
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

            <div className="grid sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-[var(--foreground-muted)]">Data coverage</p>
                <p className="font-semibold number-mono">
                  {coverage.trading_days_with_data}/{coverage.trading_days_expected} days (
                  {coverage.coverage_pct}%)
                </p>
              </div>
              <div>
                <p className="text-[var(--foreground-muted)]">Prior history for baseline</p>
                <p className="font-semibold number-mono">
                  {baseline.available_days} days
                  {baseline.first_data_date ? ` from ${baseline.first_data_date}` : ""}
                </p>
              </div>
              <div>
                <p className="text-[var(--foreground-muted)]">Holdings estimate</p>
                <p className="font-semibold">{reliability.label}</p>
              </div>
            </div>

            {baseline.description && (
              <p className="mt-3 text-xs text-[var(--foreground-muted)]">
                * Est. Holding = prior history before {data.date_range.start} plus
                net activity in range, as of {data.date_range.end}. It is a
                cumulative position, not range-only activity, so a single-day range
                still includes earlier days.
              </p>
            )}

            {coverage.warnings?.map((warning, i) => (
              <p
                key={i}
                className="mt-3 text-sm flex items-start gap-2"
                style={{ color: "var(--color-warning)" }}
              >
                <FiAlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{warning}</span>
              </p>
            ))}

            {coverage.missing_days?.length > 0 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-[var(--foreground-secondary)]">
                  {coverage.missing_days.length} trading day
                  {coverage.missing_days.length === 1 ? "" : "s"} without floorsheet data
                </summary>
                <p className="mt-2 text-xs number-mono text-[var(--foreground-muted)]">
                  {coverage.missing_days.join(", ")}
                </p>
              </details>
            )}
          </div>

          {/* Summary cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="stat-card">
              <p className="stat-label">Total Bought</p>
              <p className="stat-value number-mono">{formatNumber(summary.total_bought_qty)}</p>
              <p className="stat-change price-up">
                <FiTrendingUp className="w-4 h-4" />
                Rs. {formatAmount(summary.total_bought_amount)}
              </p>
            </div>

            <div className="stat-card">
              <p className="stat-label">Total Sold</p>
              <p className="stat-value number-mono">{formatNumber(summary.total_sold_qty)}</p>
              <p className="stat-change price-down">
                <FiTrendingDown className="w-4 h-4" />
                Rs. {formatAmount(summary.total_sold_amount)}
              </p>
            </div>

            <div className="stat-card">
              <p className="stat-label">Top {summary.top_n_count || 10} Net</p>
              <p
                className={`stat-value number-mono ${
                  summary.top_n_net > 0
                    ? "price-up"
                    : summary.top_n_net < 0
                    ? "price-down"
                    : ""
                }`}
              >
                {formatSigned(summary.top_n_net)}
              </p>
              <p className="stat-change text-[var(--foreground-muted)]">
                Rs. {formatAmount(summary.turnover_amount)} turnover
              </p>
            </div>

            <div className="stat-card">
              <p className="stat-label">Brokers Active</p>
              <p className="stat-value number-mono">{summary.brokers_matched}</p>
              <p className="stat-change text-[var(--foreground-muted)]">
                {summary.unique_buyers} buyers · {summary.unique_sellers} sellers
              </p>
            </div>
          </div>

          {/* Top movers */}
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="card p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)]">
                Top Accumulator
              </p>
              {summary.top_accumulator ? (
                <>
                  <p className="text-xl font-bold number-mono mt-1 price-up">
                    Broker {summary.top_accumulator.broker}
                  </p>
                  <p className="text-sm number-mono text-[var(--foreground-secondary)]">
                    {formatSigned(summary.top_accumulator.net_qty)} qty
                  </p>
                </>
              ) : (
                <p className="text-sm text-[var(--foreground-muted)] mt-1">—</p>
              )}
            </div>

            <div className="card p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)]">
                Top Distributor
              </p>
              {summary.top_distributor ? (
                <>
                  <p className="text-xl font-bold number-mono mt-1 price-down">
                    Broker {summary.top_distributor.broker}
                  </p>
                  <p className="text-sm number-mono text-[var(--foreground-secondary)]">
                    {formatSigned(summary.top_distributor.net_qty)} qty
                  </p>
                </>
              ) : (
                <p className="text-sm text-[var(--foreground-muted)] mt-1">—</p>
              )}
            </div>

            <div className="card p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)]">
                Concentration (HHI)
              </p>
              <p className="text-xl font-bold number-mono mt-1">
                {summary.concentration.hhi}
              </p>
              <p className="text-sm text-[var(--foreground-secondary)]">
                {summary.concentration.interpretation}
              </p>
            </div>
          </div>

          {/* Chart */}
          <div className="card p-6">
            <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
              <h2 className="text-lg font-semibold">Top 15 Brokers — Bought vs Sold</h2>
              <span className="text-xs text-[var(--foreground-muted)]">
                Self-trades {summary.self_trades_excluded ? "excluded" : "included"} (
                {summary.self_trade_qty_pct}% of quantity)
              </span>
            </div>
            <BrokerBarChart brokers={data.brokers} maxBrokers={15} />
          </div>

          {/* Table */}
          <div className="card p-0 overflow-hidden">
            <div className="px-6 pt-6 pb-4 flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-lg font-semibold">Broker Breakdown</h2>
              <div className="flex items-center gap-3">
                <span className="text-sm text-[var(--foreground-secondary)]">
                  Showing {data.brokers.length} of {summary.brokers_matched} brokers
                  {truncated ? " (sorted by server, limited)" : ""}
                </span>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="btn-secondary flex items-center gap-2 text-sm"
                >
                  <FiDownload className="w-4 h-4" />
                  CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="table-modern">
                <thead>
                  <tr>
                    {COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        className={col.align === "right" ? "text-right" : ""}
                        title={col.hint}
                      >
                        <button
                          onClick={() => toggleSort(col.key)}
                          className="inline-flex items-center gap-1 hover:text-[var(--foreground)]"
                        >
                          {col.label}
                          {sortKey === col.key &&
                            (sortDirection === "asc" ? (
                              <FiChevronUp className="w-3 h-3" />
                            ) : (
                              <FiChevronDown className="w-3 h-3" />
                            ))}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sortedBrokers.map((b) => {
                    const isExpanded = expandedBroker === b.broker;
                    const maxAbsDay = Math.max(
                      1,
                      ...b.daily_net.map((p) => Math.abs(p.net_qty))
                    );
                    return (
                      <Fragment key={b.broker}>
                        <tr
                          className="cursor-pointer"
                          onClick={() =>
                            setExpandedBroker(isExpanded ? null : b.broker)
                          }
                        >
                          <td>
                            <span className="font-semibold number-mono">
                              Broker {b.broker}
                            </span>
                            <p className="text-xs text-[var(--foreground-muted)]">
                              {b.buy_count} buys · {b.sell_count} sells
                            </p>
                          </td>
                          <td className="text-right number-mono price-up">
                            {formatNumber(b.bought_qty)}
                            <p className="text-xs text-[var(--foreground-muted)]">
                              Rs. {formatAmount(b.bought_amount)}
                            </p>
                          </td>
                          <td className="text-right number-mono price-down">
                            {formatNumber(b.sold_qty)}
                            <p className="text-xs text-[var(--foreground-muted)]">
                              Rs. {formatAmount(b.sold_amount)}
                            </p>
                          </td>
                          <td className="text-right">
                            <span
                              className={`font-semibold number-mono ${
                                b.net_qty > 0
                                  ? "price-up"
                                  : b.net_qty < 0
                                  ? "price-down"
                                  : ""
                              }`}
                            >
                              {formatSigned(b.net_qty)}
                            </span>
                          </td>
                          <td className="text-right number-mono">
                            {b.estimated_holding_qty !== null ? (
                              <>
                                {formatSigned(b.estimated_holding_qty)}
                                <p className="text-xs text-[var(--foreground-muted)]">
                                  from {formatSigned(b.baseline_qty)}
                                </p>
                              </>
                            ) : (
                              <span
                                className="text-[var(--foreground-muted)]"
                                title="No floorsheet history exists before the start of this range"
                              >
                                n/a
                              </span>
                            )}
                          </td>
                          <td className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <div className="progress-bar w-16">
                                <div
                                  className="progress-fill"
                                  style={{ width: `${Math.min(b.share_pct, 100)}%` }}
                                />
                              </div>
                              <span className="number-mono text-xs w-12 text-right">
                                {b.share_pct}%
                              </span>
                            </div>
                          </td>
                          <td>
                            <span
                              className={
                                b.net_qty > 0 ? "badge-gain" : "badge-loss"
                              }
                            >
                              {b.position === "ACCUMULATING" ? (
                                <FiTrendingUp className="w-4 h-4" />
                              ) : (
                                <FiTrendingDown className="w-4 h-4" />
                              )}
                              {b.position === "ACCUMULATING" ? "Accum" : "Distrib"}
                            </span>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr>
                            <td
                              colSpan={COLUMNS.length}
                              className="bg-[var(--background-tertiary)]"
                            >
                              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)] mb-3">
                                Broker {b.broker} — daily net quantity
                              </p>
                              <div className="space-y-1 max-h-72 overflow-y-auto pr-2">
                                {b.daily_net.map((point) => (
                                  <div
                                    key={point.date}
                                    className="flex items-center gap-3 text-xs"
                                  >
                                    <span className="number-mono w-24 shrink-0 text-[var(--foreground-secondary)]">
                                      {point.date}
                                    </span>
                                    <div className="flex-1 flex items-center">
                                      <div
                                        className="h-2 rounded-full"
                                        style={{
                                          width: `${(Math.abs(point.net_qty) / maxAbsDay) * 100}%`,
                                          marginLeft:
                                            point.net_qty < 0 ? "auto" : 0,
                                          background:
                                            point.net_qty > 0
                                              ? "var(--color-success)"
                                              : point.net_qty < 0
                                              ? "var(--color-danger)"
                                              : "var(--border-color)",
                                        }}
                                      />
                                    </div>
                                    <span
                                      className={`number-mono w-24 shrink-0 text-right font-semibold ${
                                        point.net_qty > 0
                                          ? "price-up"
                                          : point.net_qty < 0
                                          ? "price-down"
                                          : ""
                                      }`}
                                    >
                                      {formatSigned(point.net_qty)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {sortedBrokers.length === 0 && (
              <p className="px-6 py-8 text-center text-[var(--foreground-muted)]">
                No broker activity matched these filters.
              </p>
            )}
          </div>

          {data.notes?.length > 0 && (
            <div className="card p-4 space-y-1">
              {data.notes.map((note, i) => (
                <p
                  key={i}
                  className="text-xs text-[var(--foreground-muted)] flex items-start gap-2"
                >
                  <FiInfo className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{note}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
