"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  FiActivity,
  FiInfo,
  FiLink,
  FiRefreshCw,
  FiSearch,
  FiTrendingDown,
  FiTrendingUp,
} from "react-icons/fi";
import DatePresets from "@/components/DatePresets/DatePresets";
import StatStrip from "@/components/StatStrip/StatStrip";
import BrokerNav from "@/components/BrokerNav/BrokerNav";
import PageHeader from "@/components/ui/PageHeader";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { downloadCsv } from "@/app/lib/exportCsv";

const BrokerDailyFlowChart = dynamic(
  () =>
    import("@/components/BrokerDailyFlowChart/brokerDailyFlowChart"),
  {
    ssr: false,
    loading: () => <div className="h-[260px] skeleton" />,
  }
);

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

const SORTS = [
  { value: "turnover", label: "Turnover" },
  { value: "net", label: "Absolute net" },
  { value: "bought", label: "Bought quantity" },
  { value: "sold", label: "Sold quantity" },
  { value: "broker", label: "Broker number" },
];

const LISTS = [
  { value: "buys", label: "Top buys" },
  { value: "sells", label: "Top sells" },
  { value: "net", label: "Top net" },
];

export default function BrokerAnalyticsClient({
  leaderboard,
  detail,
  error,
  detailError,
  initialBroker,
  initialPreset = "today",
  initialStartDate = "",
  initialEndDate = "",
  initialSort = "turnover",
  initialMetric = "quantity",
  initialLimit = 10,
  initialExcludeSelfTrades = true,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [preset, setPreset] = useState(initialPreset);
  const [showCustom, setShowCustom] = useState(initialPreset === "custom");
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [activeList, setActiveList] = useState("buys");
  const [copied, setCopied] = useState(false);
  const [brokerQuery, setBrokerQuery] = useState("");

  const [activeBroker, setActiveBroker] = useState(initialBroker);
  const [detailData, setDetailData] = useState(detail);
  const [detailState, setDetailState] = useState("idle");
  const [detailErrorState, setDetailErrorState] = useState(detailError || "");
  const [metric, setMetric] = useState(initialMetric);
  const [excludeSelfTrades, setExcludeSelfTrades] = useState(
    initialExcludeSelfTrades
  );
  const detailRequest = useRef(null);
  const leaderboardRef = useRef(null);
  const detailColumnRef = useRef(null);

  useEffect(() => {
    setPreset(initialPreset);
    if (initialPreset !== "custom") setShowCustom(false);
  }, [initialPreset]);

  useEffect(() => {
    setExcludeSelfTrades(initialExcludeSelfTrades);
  }, [initialExcludeSelfTrades]);

  useEffect(() => {
    setActiveBroker(initialBroker);
    setDetailData(detail);
    setDetailErrorState(detailError || "");
    setMetric(initialMetric);
  }, [initialBroker, detail, detailError, initialMetric]);

  useEffect(() => {
    return () => detailRequest.current?.abort();
  }, []);

  // Match the leaderboard card height to the full right-hand detail column.
  useEffect(() => {
    const left = leaderboardRef.current;
    const right = detailColumnRef.current;
    if (!left || !right) return;

    const media = window.matchMedia("(min-width: 1024px)");

    const sync = () => {
      if (!media.matches) {
        left.style.height = "";
        left.style.maxHeight = "";
        return;
      }
      const height = right.getBoundingClientRect().height;
      if (height > 0) {
        left.style.height = `${height}px`;
        left.style.maxHeight = `${height}px`;
      }
    };

    sync();

    const observer = new ResizeObserver(sync);
    observer.observe(right);
    media.addEventListener("change", sync);

    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
    };
  }, [leaderboard, detailData, detailState]);

  const loadDetail = async (broker, overrides = {}) => {
    if (!broker) return;

    detailRequest.current?.abort();
    const controller = new AbortController();
    detailRequest.current = controller;

    const nextMetric = overrides.metric || metric;
    const nextPreset = overrides.preset || preset;
    const nextStart =
      overrides.startDate !== undefined ? overrides.startDate : startDate;
    const nextEnd =
      overrides.endDate !== undefined ? overrides.endDate : endDate;
    const nextExcludeSelfTrades =
      overrides.excludeSelfTrades !== undefined
        ? overrides.excludeSelfTrades
        : excludeSelfTrades;

    setMetric(nextMetric);
    setActiveBroker(broker);
    setDetailState("loading");
    setDetailErrorState("");

    const params = new URLSearchParams({
      broker: String(broker),
      preset: nextPreset,
      metric: nextMetric,
      limit: String(initialLimit),
      exclude_self_trades: nextExcludeSelfTrades ? "true" : "false",
    });
    if (nextPreset === "custom") {
      if (nextStart) params.set("start_date", nextStart);
      if (nextEnd) params.set("end_date", nextEnd);
    }

    try {
      const response = await fetch(
        `/api/broker-analytics/detail?${params.toString()}`,
        { signal: controller.signal, cache: "no-store" }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to load broker detail");
      }
      setDetailData(data);
      setDetailState("idle");

      const url = new URL(window.location.href);
      url.searchParams.set("broker", String(broker));
      url.searchParams.set("metric", nextMetric);
      url.searchParams.set(
        "exclude_self_trades",
        nextExcludeSelfTrades ? "true" : "false"
      );
      window.history.replaceState(null, "", url);
    } catch (err) {
      if (err.name !== "AbortError") {
        setDetailErrorState(err.message);
        setDetailState("error");
      }
    }
  };

  const buildQuery = (overrides = {}) => {
    const nextPreset = overrides.preset !== undefined ? overrides.preset : preset;
    const nextStart =
      overrides.startDate !== undefined ? overrides.startDate : startDate;
    const nextEnd =
      overrides.endDate !== undefined ? overrides.endDate : endDate;
    const broker =
      overrides.broker !== undefined ? overrides.broker : activeBroker;
    const sort = overrides.sort !== undefined ? overrides.sort : initialSort;
    const nextMetric =
      overrides.metric !== undefined ? overrides.metric : metric;
    const nextExcludeSelfTrades =
      overrides.excludeSelfTrades !== undefined
        ? overrides.excludeSelfTrades
        : excludeSelfTrades;

    const params = new URLSearchParams();
    if (broker) params.set("broker", String(broker));
    if (nextPreset) params.set("preset", nextPreset);
    params.set(
      "exclude_self_trades",
      nextExcludeSelfTrades ? "true" : "false"
    );
    if (nextPreset === "custom") {
      if (nextStart) params.set("start_date", nextStart);
      if (nextEnd) params.set("end_date", nextEnd);
    }
    if (sort) params.set("sort", sort);
    if (nextMetric) params.set("metric", nextMetric);
    params.set("limit", String(initialLimit));
    return params.toString();
  };

  const push = (overrides = {}) => {
    startTransition(() => {
      router.push(`/BrokerAnalytics?${buildQuery(overrides)}`);
    });
  };

  const selectBroker = (broker) => loadDetail(broker);
  const selectSort = (sort) => push({ sort });
  const selectMetric = (nextMetric) => {
    setMetric(nextMetric);
    loadDetail(activeBroker, { metric: nextMetric });
  };
  const toggleExcludeSelfTrades = (checked) => {
    setExcludeSelfTrades(checked);
    push({ excludeSelfTrades: checked });
  };

  const selectPreset = (value) => {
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
    startTransition(() => router.push("/BrokerAnalytics"));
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

  const rangeLabel = leaderboard?.date_range
    ? `${leaderboard.date_range.start} → ${leaderboard.date_range.end}${
        leaderboard.preset_label ? ` · ${leaderboard.preset_label}` : ""
      }`
    : "";

  const brokers = leaderboard?.brokers || [];
  const brokerNames = detail?.broker_names || leaderboard?.broker_names || {};
  const filteredBrokers = brokerQuery.trim()
    ? brokers.filter((row) =>
        String(row.broker).includes(brokerQuery.trim())
      )
    : brokers;
  const summary = detail?.summary;
  const listRows =
    activeList === "buys"
      ? detail?.top_buys
      : activeList === "sells"
      ? detail?.top_sells
      : detail?.top_net;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiActivity}
        title="Broker Analytics"
        subtitle="Who is buying and selling across the market, by broker"
        actions={
          <>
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

      <BrokerNav />

      <div className="card-compact">
        <DatePresets
          preset={preset}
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
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-[var(--foreground-secondary)]">
                Rank by
                <select
                  value={initialSort}
                  onChange={(e) => selectSort(e.target.value)}
                  className="input-field py-1.5 text-xs w-36"
                >
                  {SORTS.map((sort) => (
                    <option key={sort.value} value={sort.value}>
                      {sort.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--foreground-secondary)]">
                <input
                  type="checkbox"
                  checked={excludeSelfTrades}
                  onChange={(e) => toggleExcludeSelfTrades(e.target.checked)}
                  className="h-4 w-4"
                />
                Exclude self-trades
              </label>
              <span className="text-[11px] text-[var(--foreground-muted)]">
                {excludeSelfTrades
                  ? "Self-trades excluded"
                  : "Self-trades included"}
              </span>
            </div>
          }
        />
      </div>

      {error && (
        <ErrorBanner title="Could not load broker analytics" message={error} />
      )}

      <div
        className={
          isPending
            ? "grid lg:grid-cols-5 gap-4 items-start opacity-60"
            : "grid lg:grid-cols-5 gap-4 items-start"
        }
      >
        {/* Leaderboard */}
        <div
          ref={leaderboardRef}
          className="card p-0 overflow-hidden lg:col-span-3 flex flex-col max-h-[70vh] lg:max-h-[calc(100vh-11rem)] lg:sticky lg:top-4"
        >
          <div className="px-4 pt-3 pb-2 border-b border-[var(--border-color-light)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">Broker leaderboard</h2>
                <p className="text-xs text-muted">
                  {filteredBrokers.length}/{leaderboard?.count ?? 0} brokers
                </p>
              </div>
              <span className="text-[11px] text-[var(--foreground-muted)]">
                Click a broker
              </span>
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={!brokers.length}
                onClick={() =>
                  downloadCsv(
                    "broker-leaderboard",
                    [
                      { label: "Rank", key: "rank" },
                      { label: "Broker", key: "broker" },
                      { label: "Bought qty", key: "bought_qty" },
                      { label: "Sold qty", key: "sold_qty" },
                      { label: "Net qty", key: "net_qty" },
                      { label: "Turnover", key: "turnover" },
                      { label: "Stocks", key: "stocks_traded" },
                    ],
                    brokers
                  )
                }
              >
                CSV
              </button>
            </div>

            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--foreground-muted)]" />
              <input
                value={brokerQuery}
                onChange={(event) => setBrokerQuery(event.target.value)}
                placeholder="Search broker number…"
                className="input-field pl-9 py-1.5 text-sm"
                inputMode="numeric"
              />
            </div>
          </div>

          <div className="overflow-auto flex-1">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Broker</th>
                  <th className="text-right">Bought</th>
                  <th className="text-right">Sold</th>
                  <th className="text-right">Net</th>
                  <th className="text-right">Turnover</th>
                  <th className="text-right">Stocks</th>
                </tr>
              </thead>
              <tbody>
                {filteredBrokers.map((row) => {
                  const active = row.broker === activeBroker;
                  return (
                    <tr
                      key={row.broker}
                      onClick={() => selectBroker(row.broker)}
                      className={`cursor-pointer ${active ? "bg-[var(--background-tertiary)]" : ""}`}
                    >
                      <td>
                        <span
                          className={`number-mono text-xs ${
                            row.rank <= 3 ? "badge-gain" : ""
                          }`}
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td>
                        <span className="font-semibold number-mono">
                          Broker {row.broker}
                        </span>
                        {brokerNames[row.broker] && (
                          <p className="max-w-[180px] truncate text-xs text-[var(--foreground-muted)]">
                            {brokerNames[row.broker]}
                          </p>
                        )}
                      </td>
                      <td className="text-right number-mono">
                        {formatNumber(row.bought_qty)}
                        <p className="text-xs text-[var(--foreground-muted)]">
                          Rs. {formatAmount(row.bought_amount)}
                        </p>
                      </td>
                      <td className="text-right number-mono">
                        {formatNumber(row.sold_qty)}
                        <p className="text-xs text-[var(--foreground-muted)]">
                          Rs. {formatAmount(row.sold_amount)}
                        </p>
                      </td>
                      <td className="text-right">
                        <span
                          className={`font-semibold number-mono ${
                            row.net_qty > 0
                              ? "price-up"
                              : row.net_qty < 0
                              ? "price-down"
                              : ""
                          }`}
                        >
                          {formatSigned(row.net_qty)}
                        </span>
                      </td>
                      <td className="text-right number-mono">
                        Rs. {formatAmount(row.turnover)}
                      </td>
                      <td className="text-right number-mono">
                        {row.stocks_traded}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredBrokers.length === 0 && !error && (
            <p className="px-6 py-8 text-center text-[var(--foreground-muted)]">
              {brokers.length === 0
                ? "No broker activity in this range."
                : `No broker matches “${brokerQuery}”.`}
            </p>
          )}
        </div>

        {/* Detail */}
        <div ref={detailColumnRef} className="space-y-4 lg:col-span-2">
          {!activeBroker && (
            <div className="card-pad flex items-start gap-3">
              <FiInfo className="w-5 h-5 mt-0.5 shrink-0 text-[var(--foreground-secondary)]" />
              <div>
                <p className="font-semibold">Select a broker</p>
                <p className="text-sm text-[var(--foreground-secondary)]">
                  Click a row in the leaderboard to see its top buys, top sells
                  and net positions.
                </p>
              </div>
            </div>
          )}

          {detailErrorState && (
            <div className="card-compact text-sm" style={{ color: "var(--color-danger)" }}>
              {detailErrorState}
            </div>
          )}

          {detailState === "loading" && (
            <div className="card px-4 py-2 text-xs text-[var(--foreground-muted)]">
              Updating broker detail…
            </div>
          )}

          {detailData?.summary && (
            <>
              <div className="card-compact">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold number-mono">
                    Broker {detailData.broker}
                  </h2>
                  <span
                    className={
                      detailData.summary.net_qty >= 0 ? "badge-gain" : "badge-loss"
                    }
                  >
                    {detailData.summary.net_qty >= 0 ? "Net buyer" : "Net seller"}
                  </span>
                </div>
                {brokerNames[detailData.broker] && (
                  <p className="text-xs text-[var(--foreground-muted)] mt-1">
                    {brokerNames[detailData.broker]}
                  </p>
                )}
                <p className="text-xs text-[var(--foreground-muted)] mt-1">
                  {detailData.summary.stocks_traded} stocks ·{" "}
                  {detailData.summary.trades} trades
                </p>
              </div>

              <StatStrip
                items={[
                  {
                    label: "Bought",
                    value: formatNumber(detailData.summary.bought_qty),
                    sub: `Rs. ${formatAmount(detailData.summary.bought_amount)}`,
                    tone: "up",
                  },
                  {
                    label: "Sold",
                    value: formatNumber(detailData.summary.sold_qty),
                    sub: `Rs. ${formatAmount(detailData.summary.sold_amount)}`,
                    tone: "down",
                  },
                  {
                    label: "Net",
                    value: formatSigned(detailData.summary.net_qty),
                    sub: `Rs. ${formatAmount(detailData.summary.net_amount)}`,
                    tone:
                      detailData.summary.net_qty > 0
                        ? "up"
                        : detailData.summary.net_qty < 0
                        ? "down"
                        : "muted",
                  },
                  {
                    label: "Turnover",
                    value: `Rs. ${formatAmount(detailData.summary.turnover)}`,
                    sub: `${formatNumber(detailData.summary.gross_qty)} qty`,
                  },
                ]}
              />

              {detailData.daily?.length > 0 && (
                <div className="card-compact">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="section-title">Daily net flow</h2>
                    <span className="text-xs text-[var(--foreground-muted)]">
                      Broker {detailData.broker} · {detailData.date_range?.start} →{" "}
                      {detailData.date_range?.end} ·{" "}
                      {detailData.exclude_self_trades
                        ? "self-trades excluded"
                        : "self-trades included"}
                    </span>
                  </div>
                  <BrokerDailyFlowChart data={detailData.daily} />
                </div>
              )}

              <div className="card-compact">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="tab-group">
                    {LISTS.map((list) => (
                      <button
                        key={list.value}
                        type="button"
                        onClick={() => setActiveList(list.value)}
                        className={`tab-item ${activeList === list.value ? "active" : ""}`}
                      >
                        {list.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => selectMetric("quantity")}
                      className={`px-2 py-1 rounded text-xs ${
                        metric === "quantity"
                          ? "btn-primary"
                          : "btn-secondary"
                      }`}
                    >
                      Qty
                    </button>
                    <button
                      type="button"
                      onClick={() => selectMetric("amount")}
                      className={`px-2 py-1 rounded text-xs ${
                        metric === "amount"
                          ? "btn-primary"
                          : "btn-secondary"
                      }`}
                    >
                      Amount
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="table-modern">
                    <thead>
                      <tr>
                        <th>Symbol</th>
                        <th className="text-right">
                          {activeList === "sells" ? "Sold" : "Bought"}
                        </th>
                        <th className="text-right">Amount</th>
                        <th className="text-right">Net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(listRows || []).map((row) => (
                        <tr key={row.symbol}>
                          <td>
                            <Link href={`/Sharelist/${row.symbol}`} className="font-semibold number-mono hover:underline">
                              {row.symbol}
                            </Link>
                            <p className="text-xs text-[var(--foreground-muted)] truncate max-w-[140px]">
                              {row.security_name}
                            </p>
                          </td>
                          <td className="text-right number-mono">
                            {formatNumber(
                              activeList === "sells"
                                ? row.sold_qty
                                : row.bought_qty
                            )}
                          </td>
                          <td className="text-right number-mono">
                            Rs.{" "}
                            {formatAmount(
                              activeList === "sells"
                                ? row.sold_amount
                                : row.bought_amount
                            )}
                          </td>
                          <td className="text-right">
                            <span
                              className={`number-mono font-semibold ${
                                row.net_qty > 0
                                  ? "price-up"
                                  : row.net_qty < 0
                                  ? "price-down"
                                  : ""
                              }`}
                            >
                              {formatSigned(row.net_qty)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {(listRows || []).length === 0 && (
                  <p className="py-6 text-center text-sm text-[var(--foreground-muted)]">
                    No positions for this list.
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
