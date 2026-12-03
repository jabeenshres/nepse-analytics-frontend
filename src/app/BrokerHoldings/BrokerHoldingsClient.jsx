"use client";
import {
  useState,
  useEffect,
  useMemo,
  useRef,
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
import SymbolCombobox from "@/components/SymbolPicker/SymbolCombobox";
import DatePresets from "@/components/DatePresets/DatePresets";
import StatStrip from "@/components/StatStrip/StatStrip";
import BrokerNav from "@/components/BrokerNav/BrokerNav";
import BrokerBarChart from "@/components/BrokerBarChart/brokerBarChart";
import PageHeader from "@/components/ui/PageHeader";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { useSymbolIndex } from "@/app/lib/useSymbolIndex";

const SORT_OPTIONS = [
  { value: "net", label: "Net quantity" },
  { value: "bought", label: "Quantity bought" },
  { value: "sold", label: "Quantity sold" },
  { value: "self", label: "Self-trade quantity" },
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

function cumulativeHolding(dailyNet, baseline) {
  let running = Number(baseline || 0);
  const values = [running];
  for (const point of dailyNet || []) {
    running += Number(point.net_qty) || 0;
    values.push(running);
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = values.length <= 1 ? 0 : (index / (values.length - 1)) * 100;
      const y = 18 - ((value - min) / span) * 16;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
  return { points, start: values[0], end: values[values.length - 1] };
}

const COLUMNS = [
  { key: "broker", label: "Broker", align: "left", sortValue: (b) => b.broker },
  { key: "bought_qty", label: "Bought Qty", align: "right", hint: "Self-trades are included only when the self-trade toggle is off.", sortValue: (b) => b.bought_qty },
  { key: "sold_qty", label: "Sold Qty", align: "right", hint: "Self-trades are included only when the self-trade toggle is off.", sortValue: (b) => b.sold_qty },
  {
    key: "self_trade_qty",
    label: "Self Qty",
    align: "right",
    hint:
      "Rows where buyer_broker == seller_broker. Always shown separately; " +
      "whether they are included in Bought/Sold depends on the self-trade toggle.",
    sortValue: (b) => b.self_trade_qty || 0,
  },
  {
    key: "self_trade_pct",
    label: "Self %",
    align: "right",
    sortValue: (b) => b.self_trade_pct || 0,
  },
  {
    key: "avg_buy_rate",
    label: "Avg Buy",
    align: "right",
    sortValue: (b) => b.avg_buy_rate || 0,
  },
  {
    key: "avg_sell_rate",
    label: "Avg Sell",
    align: "right",
    sortValue: (b) => b.avg_sell_rate || 0,
  },
  { key: "ltp", label: "LTP", align: "right", sortValue: (b) => b.ltp || 0 },
  {
    key: "unrealized_pct",
    label: "Unrealized %",
    align: "right",
    hint: "Estimated from the available broker history and the latest close.",
    sortValue: (b) => b.unrealized_pct || 0,
  },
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
  const {
    symbols,
    suggested,
    error: indexError,
    loading: indexLoading,
  } = useSymbolIndex();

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
  const [minNetQty, setMinNetQty] = useState(initialMinNetQty);
  const minNetQtyTimer = useRef(null);

  // Keep local input state in sync after a server navigation.
  useEffect(() => {
    setMinNetQty(initialMinNetQty);
  }, [initialMinNetQty]);

  useEffect(
    () => () => {
      if (minNetQtyTimer.current) clearTimeout(minNetQtyTimer.current);
    },
    []
  );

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
      overrides.minNetQty !== undefined ? overrides.minNetQty : minNetQty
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

  const handleMinNetQtyChange = (value) => {
    setMinNetQty(value);
    if (minNetQtyTimer.current) clearTimeout(minNetQtyTimer.current);
    minNetQtyTimer.current = setTimeout(() => {
      push({ minNetQty: value || "0" });
    }, 500);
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
      "Self Qty",
      "Self Amount",
      "Self %",
      "Avg Buy",
      "Avg Sell",
      "LTP",
      "Unrealized %",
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
      b.self_trade_qty,
      b.self_trade_amount,
      b.self_trade_pct,
      b.avg_buy_rate,
      b.avg_sell_rate,
      b.ltp,
      b.unrealized_pct,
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
  const brokerNames = data?.broker_names || {};
  const reliability =
    RELIABILITY_STYLE[baseline?.reliability] || RELIABILITY_STYLE.none;
  const truncated = summary && summary.brokers_matched > summary.brokers_reported;

  const recentChips = recents.filter(
    (symbol) => !symbols.length || symbolMeta.has(symbol)
  );
  const suggestedChips = suggested.filter((symbol) => symbolMeta.has(symbol));

  return (
    <div className="space-y-4">
      <PageHeader
        icon={FiUsers}
        title="Broker Holdings"
        subtitle="Per-broker bought, sold and net activity from the NEPSE floorsheet"
        actions={
          <>
            {data && !data.message && (
              <span className={reliability.className}>{reliability.label}</span>
            )}
            <button
              type="button"
              onClick={copyLink}
              className="btn-secondary"
              title="Copy a link to this view"
            >
              <FiLink className="w-4 h-4" />
              {copied ? "Copied" : "Copy link"}
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="btn-secondary"
              title="Clear all filters"
            >
              <FiRefreshCw className="w-4 h-4" />
              Reset
            </button>
          </>
        }
      />

      <BrokerNav />

      {/* Controls */}
      <div className="card-compact space-y-3">
        <div className="flex flex-wrap gap-3 items-center">
          <SymbolCombobox
            symbols={symbols}
            suggested={suggested}
            value={initialSymbol}
            onSelect={selectSymbol}
            loading={indexLoading}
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
          trailing={
            <div className="flex items-center gap-2">
              <select
                value={initialSortBy}
                onChange={(e) => push({ sortBy: e.target.value })}
                aria-label="Sort brokers by"
                className="input-field py-1.5 text-xs w-36"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <select
                value={initialLimit}
                onChange={(e) => push({ limit: e.target.value })}
                aria-label="Maximum brokers"
                className="input-field py-1.5 text-xs w-24"
              >
                {LIMIT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    Top {opt}
                  </option>
                ))}
              </select>
            </div>
          }
        />

        <details className="text-sm">
          <summary className="cursor-pointer text-[var(--foreground-secondary)]">
            More filters
          </summary>
          <div className="flex flex-wrap gap-4 items-end mt-2">
            <div className="min-w-[140px]">
              <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)] mb-1">
                Min Net Qty
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={minNetQty}
                onChange={(e) => handleMinNetQtyChange(e.target.value)}
                aria-label="Minimum absolute net quantity"
                className="input-field number-mono"
              />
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
        </details>
      </div>

      {/* Empty state: no API call until a symbol is chosen. */}
      {!initialSymbol && (
        <div className="card p-8 space-y-6">
          <div className="flex items-start gap-3">
            <FiSearch className="w-6 h-6 mt-0.5 text-[var(--foreground-muted)]" />
            <div>
              <h2 className="section-title">Pick a stock to begin</h2>
              <p className="text-sm text-[var(--foreground-secondary)]">
                Type a symbol or company name above. Suggestions filter instantly —
                nothing is queried until you pick a stock.
              </p>
            </div>
          </div>

          {indexLoading && (
            <p className="text-sm text-muted">Loading symbol suggestions…</p>
          )}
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
        <ErrorBanner title="Could not load broker holdings" message={error} />
      )}

      {data?.message && (
        <div className="card-pad flex items-start gap-3">
          <FiInfo className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
          <div>
            <p className="font-semibold">{data.symbol}</p>
            <p className="text-sm text-secondary">{data.message}</p>
          </div>
        </div>
      )}

      {data && !data.message && (
        <div className={isPending ? "space-y-6 opacity-60 transition-opacity" : "space-y-6"}>
          {/* Price strip */}
          {price && (
            <div className="card-compact">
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

          {/* Coverage + reliability, collapsed to one line */}
          <details
            className="card px-4 py-2.5"
            style={{
              borderColor:
                coverage.coverage_pct < 100
                  ? "var(--color-warning)"
                  : "var(--color-success)",
            }}
          >
            <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2 font-semibold">
                <FiBarChart2 className="w-4 h-4" />
                {data.symbol} · {data.security_name}
              </span>
              <span className="text-xs number-mono text-[var(--foreground-secondary)]">
                {coverage.trading_days_with_data}/{coverage.trading_days_expected} days (
                {coverage.coverage_pct}%) · {reliability.label} ·{" "}
                {data.date_range.start} → {data.date_range.end}
              </span>
            </summary>

            <div className="mt-3 grid sm:grid-cols-3 gap-3 text-sm">
              <div>
                <p className="text-[var(--foreground-muted)]">Prior history</p>
                <p className="font-semibold number-mono">
                  {baseline.available_days} days
                  {baseline.first_data_date ? ` from ${baseline.first_data_date}` : ""}
                </p>
              </div>
              <div>
                <p className="text-[var(--foreground-muted)]">Holdings estimate</p>
                <p className="font-semibold">{reliability.label}</p>
              </div>
              <div>
                <p className="text-[var(--foreground-muted)]">Self-trades</p>
                <p className="font-semibold number-mono">
                  {summary.self_trade_qty_pct}% of quantity
                </p>
              </div>
            </div>

            {baseline.description && (
              <p className="mt-2 text-xs text-[var(--foreground-muted)]">
                * Est. Holding = prior history before {data.date_range.start} plus
                net activity in range, as of {data.date_range.end}.
              </p>
            )}

            {coverage.warnings?.map((warning, i) => (
              <p
                key={i}
                className="mt-2 text-sm flex items-start gap-2"
                style={{ color: "var(--color-warning)" }}
              >
                <FiAlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{warning}</span>
              </p>
            ))}

            {coverage.missing_days?.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-[var(--foreground-secondary)]">
                  {coverage.missing_days.length} trading day
                  {coverage.missing_days.length === 1 ? "" : "s"} without floorsheet data
                </summary>
                <p className="mt-1 text-xs number-mono text-[var(--foreground-muted)]">
                  {coverage.missing_days.join(", ")}
                </p>
              </details>
            )}
          </details>

          <StatStrip
            items={[
              {
                label: `Total Bought ${
                  summary.self_trades_excluded ? "(excl. self)" : "(incl. self)"
                }`,
                value: formatNumber(summary.total_bought_qty),
                sub: `Rs. ${formatAmount(summary.total_bought_amount)}`,
                tone: "up",
              },
              {
                label: `Total Sold ${
                  summary.self_trades_excluded ? "(excl. self)" : "(incl. self)"
                }`,
                value: formatNumber(summary.total_sold_qty),
                sub: `Rs. ${formatAmount(summary.total_sold_amount)}`,
                tone: "down",
              },
              {
                label: `Top ${summary.top_n_count || 10} Net`,
                value: formatSigned(summary.top_n_net),
                sub: `Rs. ${formatAmount(summary.turnover_amount)} turnover`,
                tone: summary.top_n_net > 0 ? "up" : summary.top_n_net < 0 ? "down" : "muted",
              },
              {
                label: "Brokers Active",
                value: summary.brokers_matched,
                sub: `${summary.unique_buyers} buyers · ${summary.unique_sellers} sellers`,
              },
            ]}
          />

          <StatStrip
            items={[
              {
                label: "Top Accumulator",
                value: summary.top_accumulator
                  ? `Broker ${summary.top_accumulator.broker}`
                  : "—",
                sub: summary.top_accumulator
                  ? `${formatSigned(summary.top_accumulator.net_qty)} qty`
                  : "",
                tone: "up",
              },
              {
                label: "Top Distributor",
                value: summary.top_distributor
                  ? `Broker ${summary.top_distributor.broker}`
                  : "—",
                sub: summary.top_distributor
                  ? `${formatSigned(summary.top_distributor.net_qty)} qty`
                  : "",
                tone: "down",
              },
              {
                label: "Concentration (HHI)",
                value: summary.concentration.hhi,
                sub: summary.concentration.interpretation,
              },
              {
                label: "Self-trade share",
                value: `${summary.self_trade_qty_pct}%`,
                sub: `${formatNumber(summary.self_trade_qty)} qty · ${
                  summary.self_trades_excluded ? "excluded" : "included"
                }`,
              },
            ]}
          />

          {/* Floorsheet reconciliation: gross, self and ex-self totals */}
          <div className="card-pad">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="section-title">Floorsheet reconciliation</h2>
              <span className="text-xs text-muted">
                Every trade has one buyer and one seller, so gross bought and sold
                totals match. Self-trades are counted once in gross quantity.
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="card-compact">
                <p className="label-caps">Gross floorsheet</p>
                <p className="mt-1 text-lg font-semibold number-mono">
                  {formatNumber(summary.gross_qty)} qty
                </p>
                <p className="text-xs text-muted number-mono">
                  Rs. {formatAmount(summary.gross_amount)}
                </p>
              </div>
              <div className="card-compact">
                <p className="label-caps">Self-trades</p>
                <p className="mt-1 text-lg font-semibold number-mono">
                  {formatNumber(summary.self_trade_qty)} qty
                </p>
                <p className="text-xs text-muted number-mono">
                  Rs. {formatAmount(summary.self_trade_amount)} ·{" "}
                  {summary.self_trade_count} rows
                </p>
              </div>
              <div className="card-compact">
                <p className="label-caps">Excluding self-trades</p>
                <p className="mt-1 text-lg font-semibold number-mono">
                  {formatNumber(summary.qty_excl_self)} qty
                </p>
                <p className="text-xs text-muted number-mono">
                  Rs. {formatAmount(summary.amount_excl_self)}
                </p>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="card p-0 overflow-hidden">
            <div className="px-6 pt-6 pb-4 flex items-center justify-between flex-wrap gap-2">
              <h2 className="section-title">Broker Breakdown</h2>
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
                    const cumulative = cumulativeHolding(
                      b.daily_net,
                      b.baseline_qty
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
                            {brokerNames[b.broker] && (
                              <p className="max-w-[180px] truncate text-xs text-[var(--foreground-muted)]">
                                {brokerNames[b.broker]}
                              </p>
                            )}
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
                          <td className="text-right number-mono">
                            {formatNumber(b.self_trade_qty)}
                            <p className="text-xs text-[var(--foreground-muted)]">
                              Rs. {formatAmount(b.self_trade_amount)}
                            </p>
                          </td>
                          <td className="text-right number-mono">
                            {b.self_trade_pct}%
                          </td>
                          <td className="text-right number-mono">
                            {formatAmount(b.avg_buy_rate)}
                          </td>
                          <td className="text-right number-mono">
                            {formatAmount(b.avg_sell_rate)}
                          </td>
                          <td className="text-right number-mono">
                            {formatAmount(b.ltp)}
                          </td>
                          <td
                            className={`text-right number-mono ${
                              (b.unrealized_pct || 0) >= 0
                                ? "price-up"
                                : "price-down"
                            }`}
                          >
                            {b.unrealized_pct === null ||
                            b.unrealized_pct === undefined
                              ? "—"
                              : `${b.unrealized_pct >= 0 ? "+" : ""}${Number(
                                  b.unrealized_pct
                                ).toFixed(2)}%`}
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
                                b.net_qty > 0
                                  ? "badge-gain"
                                  : b.net_qty < 0
                                  ? "badge-loss"
                                  : "signal-hold"
                              }
                            >
                              {b.position === "ACCUMULATING" ? (
                                <FiTrendingUp className="w-4 h-4" />
                              ) : b.position === "DISTRIBUTING" ? (
                                <FiTrendingDown className="w-4 h-4" />
                              ) : null}
                              {b.position === "ACCUMULATING"
                                ? "Accum"
                                : b.position === "DISTRIBUTING"
                                ? "Distrib"
                                : "Neutral"}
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
                              <div className="mb-3">
                                <div className="flex items-center justify-between text-xs text-[var(--foreground-secondary)]">
                                  <span>
                                    Cumulative from baseline
                                    {b.baseline_qty === null
                                      ? " (no prior history)"
                                      : ` ${formatSigned(b.baseline_qty)}`}
                                  </span>
                                  <span className="number-mono">
                                    {formatSigned(cumulative.start)} →{" "}
                                    {formatSigned(cumulative.end)}
                                  </span>
                                </div>
                                <svg
                                  viewBox="0 0 100 20"
                                  className="mt-2 h-16 w-full"
                                  preserveAspectRatio="none"
                                  role="img"
                                  aria-label={`Cumulative net quantity for broker ${b.broker}`}
                                >
                                  <polyline
                                    points={cumulative.points}
                                    fill="none"
                                    stroke="var(--color-accent)"
                                    strokeWidth="1.5"
                                    vectorEffect="non-scaling-stroke"
                                  />
                                </svg>
                              </div>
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

          {/* Chart below the table so the broker rows are the first content block */}
          <div className="card-compact">
            <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
              <h2 className="section-title">Top 15 Brokers — Bought vs Sold</h2>
              <span className="text-xs text-[var(--foreground-muted)]">
                Self-trades {summary.self_trades_excluded ? "excluded" : "included"} (
                {summary.self_trade_qty_pct}% of quantity)
              </span>
            </div>
            <BrokerBarChart brokers={data.brokers} maxBrokers={15} />
          </div>

          {data.notes?.length > 0 && (
            <div className="card-compact space-y-1">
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
