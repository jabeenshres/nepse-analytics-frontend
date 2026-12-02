"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  FiActivity,
  FiAlertTriangle,
  FiInfo,
  FiLink,
  FiRefreshCw,
  FiTrendingDown,
  FiTrendingUp,
} from "react-icons/fi";
import DatePresets from "@/components/DatePresets/DatePresets";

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
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [preset, setPreset] = useState(initialPreset);
  const [showCustom, setShowCustom] = useState(initialPreset === "custom");
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [activeList, setActiveList] = useState("buys");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPreset(initialPreset);
    if (initialPreset !== "custom") setShowCustom(false);
  }, [initialPreset]);

  const buildQuery = (overrides = {}) => {
    const nextPreset = overrides.preset !== undefined ? overrides.preset : preset;
    const nextStart =
      overrides.startDate !== undefined ? overrides.startDate : startDate;
    const nextEnd =
      overrides.endDate !== undefined ? overrides.endDate : endDate;
    const broker =
      overrides.broker !== undefined ? overrides.broker : initialBroker;
    const sort = overrides.sort !== undefined ? overrides.sort : initialSort;
    const metric =
      overrides.metric !== undefined ? overrides.metric : initialMetric;

    const params = new URLSearchParams();
    if (broker) params.set("broker", String(broker));
    if (nextPreset) params.set("preset", nextPreset);
    if (nextPreset === "custom") {
      if (nextStart) params.set("start_date", nextStart);
      if (nextEnd) params.set("end_date", nextEnd);
    }
    if (sort) params.set("sort", sort);
    if (metric) params.set("metric", metric);
    params.set("limit", String(initialLimit));
    return params.toString();
  };

  const push = (overrides = {}) => {
    startTransition(() => {
      router.push(`/BrokerAnalytics?${buildQuery(overrides)}`);
    });
  };

  const selectBroker = (broker) => push({ broker });
  const selectSort = (sort) => push({ sort });
  const selectMetric = (metric) => push({ metric });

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
  const summary = detail?.summary;
  const listRows =
    activeList === "buys"
      ? detail?.top_buys
      : activeList === "sells"
      ? detail?.top_sells
      : detail?.top_net;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-1 flex items-center gap-2">
            <FiActivity className="w-7 h-7" />
            Broker Analytics
          </h1>
          <p className="text-[var(--foreground-muted)]">
            Who is buying and selling across the market, by broker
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

      <div className="card p-4 space-y-3">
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
        />
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[170px]">
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)] mb-1">
              Rank brokers by
            </label>
            <select
              value={initialSort}
              onChange={(e) => selectSort(e.target.value)}
              className="input-field"
            >
              {SORTS.map((sort) => (
                <option key={sort.value} value={sort.value}>
                  {sort.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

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
              Could not load broker analytics
            </p>
            <p className="text-sm text-[var(--foreground-secondary)]">{error}</p>
          </div>
        </div>
      )}

      <div
        className={
          isPending
            ? "grid lg:grid-cols-5 gap-6 opacity-60"
            : "grid lg:grid-cols-5 gap-6"
        }
      >
        {/* Leaderboard */}
        <div className="card p-0 overflow-hidden lg:col-span-3">
          <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Broker leaderboard</h2>
              <p className="text-xs text-[var(--foreground-muted)]">
                {leaderboard?.count ?? 0} brokers active
              </p>
            </div>
            <span className="text-xs text-[var(--foreground-muted)]">
              Click a broker
            </span>
          </div>

          <div className="overflow-x-auto">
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
                {brokers.map((row) => {
                  const active = row.broker === initialBroker;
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

          {brokers.length === 0 && !error && (
            <p className="px-6 py-8 text-center text-[var(--foreground-muted)]">
              No broker activity in this range.
            </p>
          )}
        </div>

        {/* Detail */}
        <div className="space-y-4 lg:col-span-2">
          {!initialBroker && (
            <div className="card p-6 flex items-start gap-3">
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

          {detailError && (
            <div className="card p-4 text-sm" style={{ color: "var(--color-danger)" }}>
              {detailError}
            </div>
          )}

          {detail?.summary && (
            <>
              <div className="card p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold number-mono">
                    Broker {detail.broker}
                  </h2>
                  <span
                    className={
                      detail.summary.net_qty >= 0 ? "badge-gain" : "badge-loss"
                    }
                  >
                    {detail.summary.net_qty >= 0 ? "Net buyer" : "Net seller"}
                  </span>
                </div>
                <p className="text-xs text-[var(--foreground-muted)] mt-1">
                  {detail.summary.stocks_traded} stocks ·{" "}
                  {detail.summary.trades} trades
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="stat-card">
                  <p className="stat-label">Bought</p>
                  <p className="stat-value number-mono">
                    {formatNumber(detail.summary.bought_qty)}
                  </p>
                  <p className="stat-change price-up">
                    Rs. {formatAmount(detail.summary.bought_amount)}
                  </p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Sold</p>
                  <p className="stat-value number-mono">
                    {formatNumber(detail.summary.sold_qty)}
                  </p>
                  <p className="stat-change price-down">
                    Rs. {formatAmount(detail.summary.sold_amount)}
                  </p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Net</p>
                  <p
                    className={`stat-value number-mono ${
                      detail.summary.net_qty > 0
                        ? "price-up"
                        : detail.summary.net_qty < 0
                        ? "price-down"
                        : ""
                    }`}
                  >
                    {formatSigned(detail.summary.net_qty)}
                  </p>
                  <p className="stat-change text-[var(--foreground-muted)]">
                    Rs. {formatAmount(detail.summary.net_amount)}
                  </p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Turnover</p>
                  <p className="stat-value number-mono">
                    Rs. {formatAmount(detail.summary.turnover)}
                  </p>
                  <p className="stat-change text-[var(--foreground-muted)]">
                    {formatNumber(detail.summary.gross_qty)} qty
                  </p>
                </div>
              </div>

              <div className="card p-4">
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
                        initialMetric === "quantity"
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
                        initialMetric === "amount"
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
                            <span className="font-semibold number-mono">
                              {row.symbol}
                            </span>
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
