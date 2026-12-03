"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FiBarChart2,
  FiInfo,
  FiLink,
  FiRefreshCw,
} from "react-icons/fi";
import SymbolCombobox from "@/components/SymbolPicker/SymbolCombobox";
import DatePresets from "@/components/DatePresets/DatePresets";
import Pagination from "@/components/Pagination/pagination";
import StatStrip from "@/components/StatStrip/StatStrip";
import PageHeader from "@/components/ui/PageHeader";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { useSymbolIndex } from "@/app/lib/useSymbolIndex";
import { downloadCsv } from "@/app/lib/exportCsv";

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
  analysis,
  pairs,
  error,
  initialSymbol,
  initialPreset = "today",
  initialStartDate = "",
  initialEndDate = "",
  initialBuyer = "",
  initialSeller = "",
  initialPage = 1,
  initialPageSize = 100,
  pageSizes = [50, 100, 250, 500],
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
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [recents, setRecents] = useState([]);
  const [copied, setCopied] = useState(false);
  const [buyer, setBuyer] = useState(initialBuyer);
  const [seller, setSeller] = useState(initialSeller);
  const [sortKey, setSortKey] = useState("");
  const [sortDir, setSortDir] = useState("desc");

  useEffect(() => {
    setPreset(initialPreset);
    if (initialPreset !== "custom") setShowCustom(false);
  }, [initialPreset]);

  useEffect(() => {
    setBuyer(initialBuyer);
  }, [initialBuyer]);

  useEffect(() => {
    setSeller(initialSeller);
  }, [initialSeller]);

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
    const nextBuyer = overrides.buyer !== undefined ? overrides.buyer : initialBuyer;
    const nextSeller =
      overrides.seller !== undefined ? overrides.seller : initialSeller;

    const params = new URLSearchParams();
    if (symbol) params.set("symbol", symbol);
    if (nextPreset) params.set("preset", nextPreset);
    if (nextPreset === "custom") {
      if (nextStart) params.set("start_date", nextStart);
      if (nextEnd) params.set("end_date", nextEnd);
    }
    if (nextBuyer) params.set("buyer", nextBuyer);
    if (nextSeller) params.set("seller", nextSeller);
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

  const applyBrokerFilters = () => {
    push({ buyer: buyer.trim(), seller: seller.trim(), page: 1 });
  };

  const clearBrokerFilters = () => {
    setBuyer("");
    setSeller("");
    push({ buyer: "", seller: "", page: 1 });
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

  const recentChips = recents.filter(
    (symbol) => !symbols.length || symbolMeta.has(symbol)
  );
  const suggestedChips = suggested.filter((symbol) => symbolMeta.has(symbol));

  const summary = data?.summary;
  const startRow = data?.count
    ? (data.page - 1) * data.page_size + 1
    : 0;
  const endRow = data?.count
    ? Math.min(data.page * data.page_size, data.count)
    : 0;

  const sortedTransactions = useMemo(() => {
    const rows = [...(data?.transactions || [])];
    if (!sortKey) return rows;
    rows.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av === bv) return 0;
      return (av > bv ? 1 : -1) * (sortDir === "asc" ? 1 : -1);
    });
    return rows;
  }, [data, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        icon={FiBarChart2}
        title="Floorsheet"
        subtitle="Day-wise NEPSE transactions for a stock"
        actions={
          <>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  `floorsheet-${data?.symbol || "data"}`,
                  [
                    { label: "Date", key: "transaction_date" },
                    { label: "Txn", key: "transaction_no" },
                    { label: "Buyer", key: "buyer_broker" },
                    { label: "Seller", key: "seller_broker" },
                    { label: "Quantity", key: "quantity" },
                    { label: "Rate", key: "rate" },
                    { label: "Amount", key: "amount" },
                  ],
                  data?.transactions || []
                )
              }
              className="btn-secondary"
              disabled={!data?.transactions?.length}
            >
              CSV
            </button>
            <button type="button" onClick={copyLink} className="btn-secondary">
              <FiLink className="w-4 h-4" />
              {copied ? "Copied" : "Copy link"}
            </button>
            <button type="button" onClick={resetAll} className="btn-secondary">
              <FiRefreshCw className="w-4 h-4" />
              Reset
            </button>
          </>
        }
      />

      {/* Controls */}
      <div className="card-compact space-y-4">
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
          trailing={
            <label className="flex items-center gap-2 text-xs text-[var(--foreground-secondary)]">
              Rows
              <select
                value={initialPageSize}
                onChange={(e) => push({ pageSize: e.target.value, page: 1 })}
                className="input-field py-1.5 w-20"
              >
                {pageSizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          }
        />

        <div className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="label-caps mb-1 block">Buyer broker</span>
            <input
              type="number"
              min="1"
              placeholder="Any"
              className="input-field w-32 number-mono"
              value={buyer}
              onChange={(e) => setBuyer(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && applyBrokerFilters()}
            />
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Seller broker</span>
            <input
              type="number"
              min="1"
              placeholder="Any"
              className="input-field w-32 number-mono"
              value={seller}
              onChange={(e) => setSeller(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && applyBrokerFilters()}
            />
          </label>
          <button type="button" onClick={applyBrokerFilters} className="btn-primary">
            Apply brokers
          </button>
          {(initialBuyer || initialSeller) && (
            <button
              type="button"
              onClick={clearBrokerFilters}
              className="btn-secondary"
            >
              Clear brokers
            </button>
          )}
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
        <ErrorBanner title="Could not load floorsheet data" message={error} />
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
        <div className={isPending ? "space-y-4 opacity-60" : "space-y-4"}>
          <div className="card px-4 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FiBarChart2 className="w-4 h-4" />
                <span className="font-semibold text-sm">
                  {data.symbol} · {data.security_name}
                </span>
              </div>
              <span className="text-xs number-mono text-[var(--foreground-secondary)]">
                {data.date_range.start} → {data.date_range.end}
                {data.preset_label ? ` · ${data.preset_label}` : ""}
              </span>
            </div>
          </div>

          {summary && (
            <StatStrip
              items={[
                {
                  label: "Trades",
                  value: formatNumber(summary.transaction_count),
                },
                {
                  label: "Quantity",
                  value: formatNumber(summary.total_quantity),
                },
                {
                  label: "Amount",
                  value: `Rs. ${formatAmount(summary.total_amount)}`,
                },
                {
                  label: "Average Rate",
                  value: formatAmount(summary.avg_rate),
                },
              ]}
            />
          )}

          {analysis?.large_block_trades && (
            <div className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-4 pt-5">
                <div>
                  <h2 className="section-title">Large Block Trades</h2>
                  <p className="text-xs text-muted">
                    Quantity ≥ {formatNumber(analysis.large_block_trades.threshold_quantity)}{" "}
                    (5× the average trade in this range)
                  </p>
                </div>
                <span className="text-xs number-mono text-[var(--foreground-secondary)]">
                  {analysis.date_range?.start} → {analysis.date_range?.end}
                </span>
              </div>

              {analysis.large_block_trades.trades?.length > 0 ? (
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
                      {analysis.large_block_trades.trades.map((row) => (
                        <tr key={`${row.transaction_date}-${row.transaction_no}`}>
                          <td className="number-mono">{row.transaction_date}</td>
                          <td className="text-right number-mono">{row.transaction_no}</td>
                          <td className="text-right number-mono">{row.buyer_broker}</td>
                          <td className="text-right number-mono">{row.seller_broker}</td>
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
              ) : (
                <p className="px-6 pb-6 text-sm text-muted">
                  No trades in this range exceeded the large-block threshold.
                </p>
              )}
            </div>
          )}

          {pairs?.pairs && (
            <div className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-4 pt-5">
                <div>
                  <h2 className="section-title">Broker Pairs</h2>
                  <p className="text-xs text-muted">
                    Top buyer/seller pairs by quantity · self-trades excluded
                  </p>
                </div>
                <span className="text-xs number-mono text-[var(--foreground-secondary)]">
                  {formatNumber(pairs.totals?.quantity)} qty · {formatNumber(pairs.totals?.trades)} trades
                </span>
              </div>
              {pairs.pairs.length ? (
                <div className="overflow-x-auto">
                  <table className="table-modern">
                    <thead>
                      <tr>
                        <th>Buyer</th>
                        <th>Seller</th>
                        <th className="text-right">Quantity</th>
                        <th className="text-right">Amount</th>
                        <th className="text-right">Trades</th>
                        <th className="text-right">Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pairs.pairs.map((row) => (
                        <tr key={`${row.buyer_broker}-${row.seller_broker}`}>
                          <td className="number-mono">
                            {pairs.broker_names?.[row.buyer_broker] || `Broker ${row.buyer_broker}`}
                          </td>
                          <td className="number-mono">
                            {pairs.broker_names?.[row.seller_broker] || `Broker ${row.seller_broker}`}
                          </td>
                          <td className="text-right number-mono">{formatNumber(row.quantity)}</td>
                          <td className="text-right number-mono">Rs. {formatAmount(row.amount)}</td>
                          <td className="text-right number-mono">{formatNumber(row.trades)}</td>
                          <td className="text-right number-mono">{row.share_pct}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="px-6 pb-6 text-sm text-muted">No broker pairs in this range.</p>
              )}
            </div>
          )}

          <div className="card p-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-4 pt-5">
              <h2 className="section-title">Transactions</h2>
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
                    <th className="text-right">
                      <button type="button" onClick={() => toggleSort("quantity")} className="hover:text-[var(--foreground)]">Quantity</button>
                    </th>
                    <th className="text-right">
                      <button type="button" onClick={() => toggleSort("rate")} className="hover:text-[var(--foreground)]">Rate</button>
                    </th>
                    <th className="text-right">
                      <button type="button" onClick={() => toggleSort("amount")} className="hover:text-[var(--foreground)]">Amount</button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedTransactions.map((row) => (
                    <tr key={`${row.transaction_date}-${row.transaction_no}`}>
                      <td className="number-mono">{row.transaction_date}</td>
                      <td className="text-right number-mono">{row.transaction_no}</td>
                      <td className="text-right number-mono">
                        <Link href={`/BrokerAnalytics?broker=${row.buyer_broker}`} className="hover:underline">
                          {row.buyer_broker}
                        </Link>
                      </td>
                      <td className="text-right number-mono">
                        <Link href={`/BrokerAnalytics?broker=${row.seller_broker}`} className="hover:underline">
                          {row.seller_broker}
                        </Link>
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
              <p className="px-6 py-8 text-center text-muted">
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
