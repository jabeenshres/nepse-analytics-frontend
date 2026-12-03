"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FiAlertTriangle, FiRefreshCw, FiSearch } from "react-icons/fi";
import PageHeader from "@/components/ui/PageHeader";
import ErrorBanner from "@/components/ui/ErrorBanner";
import EmptyState from "@/components/ui/EmptyState";
import SecurityTypeFilter from "@/components/ui/SecurityTypeFilter";

const STOCK_TYPES = [
  { value: "stock", label: "Stocks" },
  { value: "mutual_fund", label: "Mutual Funds" },
  { value: "debenture", label: "Debentures" },
  { value: "all", label: "All Types" },
];

const formatPrice = (price) => {
  if (!price && price !== 0) return "N/A";
  return parseFloat(price).toLocaleString("en-NP", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const pretty = (value) =>
  String(value || "")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function UnusualActivityClient({
  data,
  error,
  initialLookback,
  initialVolumeThreshold,
  initialPriceThreshold,
  initialMinVolume,
  initialStockType,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [lookback, setLookback] = useState(initialLookback);
  const [volumeThreshold, setVolumeThreshold] = useState(initialVolumeThreshold);
  const [priceThreshold, setPriceThreshold] = useState(initialPriceThreshold);
  const [minVolume, setMinVolume] = useState(initialMinVolume);
  const [stockType, setStockType] = useState(initialStockType);

  const navigate = (url) => startTransition(() => router.push(url));

  const buildUrl = (updates = {}) => {
    const finalLookback = updates.lookback ?? lookback;
    const finalVolume = updates.volumeThreshold ?? volumeThreshold;
    const finalPrice = updates.priceThreshold ?? priceThreshold;
    const finalMinVolume = updates.minVolume ?? minVolume;
    const finalStockType = updates.stockType ?? stockType;

    const params = new URLSearchParams({
      days_lookback: String(finalLookback || 30),
      volume_threshold: String(finalVolume || 1.5),
      price_threshold: String(finalPrice || 4),
      min_volume: String(finalMinVolume || 10000),
      stock_type: finalStockType || "stock",
    });
    return `/UnusualActivity?${params.toString()}`;
  };

  const apply = () => navigate(buildUrl());
  const reset = () => {
    setLookback(30);
    setVolumeThreshold(1.5);
    setPriceThreshold(4);
    setMinVolume(10000);
    setStockType("stock");
    navigate(
      "/UnusualActivity?days_lookback=30&volume_threshold=1.5&price_threshold=4&min_volume=10000&stock_type=stock"
    );
  };

  const stocks = data?.stocks || [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiAlertTriangle}
        title="Unusual Activity"
        subtitle="Volume spikes with relatively stable prices — a possible accumulation signal."
      />

      {error && (
        <ErrorBanner title="Could not load unusual activity" message={error} />
      )}

      <div className="card-compact space-y-4">
        <SecurityTypeFilter
          value={stockType}
          onChange={(value) => {
            setStockType(value);
            navigate(buildUrl({ stockType: value }));
          }}
          options={STOCK_TYPES}
        />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <label className="block">
            <span className="label-caps mb-1 block">Lookback days</span>
            <input
              type="number"
              min="7"
              max="90"
              className="input-field"
              value={lookback}
              onChange={(e) => setLookback(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Volume threshold</span>
            <input
              type="number"
              min="1"
              step="0.1"
              className="input-field"
              value={volumeThreshold}
              onChange={(e) => setVolumeThreshold(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Price threshold %</span>
            <input
              type="number"
              min="0"
              step="0.5"
              className="input-field"
              value={priceThreshold}
              onChange={(e) => setPriceThreshold(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Min volume</span>
            <input
              type="number"
              min="0"
              step="1000"
              className="input-field"
              value={minVolume}
              onChange={(e) => setMinVolume(e.target.value)}
            />
          </label>
          <div className="flex items-end gap-2 sm:col-span-2">
            <button onClick={apply} className="btn-primary flex items-center gap-2">
              <FiSearch className="h-4 w-4" />
              Apply
            </button>
            <button onClick={reset} className="btn-secondary flex items-center gap-2">
              <FiRefreshCw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>

        <p className="text-xs text-muted">
          {data?.analysis_date ? `Data as of ${data.analysis_date} · ` : ""}
          {data?.total_unusual_stocks ?? stocks.length} stocks matched ·{" "}
          {data?.lookback_days ?? lookback}-day lookback · volume ≥{" "}
          {data?.parameters?.volume_threshold ?? volumeThreshold}x · price move ≤{" "}
          {data?.parameters?.price_threshold ?? priceThreshold}%
        </p>
      </div>

      <div className={`card overflow-hidden ${isPending ? "opacity-60" : ""}`}>
        {stocks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Company</th>
                  <th className="text-right">Price</th>
                  <th className="text-right">Score</th>
                  <th className="text-right">Unusual Days</th>
                  <th className="text-right">Max Spike</th>
                  <th className="text-right">Avg Trade Trend</th>
                  <th className="text-right">Consecutive</th>
                  <th>Patterns</th>
                </tr>
              </thead>
              <tbody>
                {stocks.map((stock) => (
                  <tr key={stock.symbol}>
                    <td className="font-semibold number-mono">{stock.symbol}</td>
                    <td className="max-w-[200px] truncate text-secondary">
                      {stock.security_name}
                    </td>
                    <td className="text-right number-mono">
                      {formatPrice(stock.current_price)}
                    </td>
                    <td className="text-right">
                      <span className="rounded bg-[var(--color-accent)]/20 px-2 py-1 font-semibold text-[var(--color-accent)] number-mono">
                        {stock.suspicion_score?.toFixed(1)}
                      </span>
                    </td>
                    <td className="text-right number-mono">
                      {stock.unusual_activity_days}
                    </td>
                    <td className="text-right number-mono price-up">
                      {stock.metrics?.max_volume_spike?.toFixed(2)}x
                    </td>
                    <td className="text-right text-xs text-secondary">
                      {pretty(stock.metrics?.avg_trade_size_trend)}
                    </td>
                    <td className="text-right number-mono">
                      {stock.metrics?.consecutive_unusual_days}
                    </td>
                    <td>
                      <div className="flex max-w-[280px] flex-wrap gap-1">
                        {(stock.patterns_detected || []).map((pattern) => (
                          <span
                            key={pattern}
                            className="rounded bg-[var(--background-tertiary)] px-2 py-0.5 text-[10px] text-secondary"
                          >
                            {pretty(pattern)}
                          </span>
                        ))}
                        {(stock.patterns_detected || []).length === 0 && (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={FiAlertTriangle}
            title="No unusual activity found"
            description="Try a longer lookback, a lower volume threshold, or a different security type."
          />
        )}
      </div>

      <p className="text-xs text-muted">
        Suspicion scores and patterns are deterministic volume/price rules, not a
        forecast.
      </p>
    </div>
  );
}
