"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FiActivity, FiRefreshCw, FiSearch } from "react-icons/fi";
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

const formatNumber = (value) => {
  if (value === null || value === undefined) return "—";
  return Number(value).toLocaleString("en-NP");
};

export default function VolumeSpikesClient({
  data,
  error,
  initialDays,
  initialThreshold,
  initialBaselineDays,
  initialStockType,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [days, setDays] = useState(initialDays);
  const [threshold, setThreshold] = useState(initialThreshold);
  const [baselineDays, setBaselineDays] = useState(initialBaselineDays);
  const [stockType, setStockType] = useState(initialStockType);

  const navigate = (url) => startTransition(() => router.push(url));

  const buildUrl = (updates = {}) => {
    const finalDays = updates.days ?? days;
    const finalThreshold = updates.threshold ?? threshold;
    const finalBaseline = updates.baselineDays ?? baselineDays;
    const finalStockType = updates.stockType ?? stockType;

    const params = new URLSearchParams({
      days: String(finalDays || 10),
      threshold: String(finalThreshold || 2.5),
      baseline_days: String(finalBaseline || 20),
      stock_type: finalStockType || "stock",
    });
    return `/VolumeSpikes?${params.toString()}`;
  };

  const apply = () => navigate(buildUrl());
  const reset = () => {
    setDays(10);
    setThreshold(2.5);
    setBaselineDays(20);
    setStockType("stock");
    navigate("/VolumeSpikes?days=10&threshold=2.5&baseline_days=20&stock_type=stock");
  };

  const stocks = data?.stocks || [];
  const summary = data?.summary || {};
  const parameters = data?.parameters || {};

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiActivity}
        title="Volume Spikes"
        subtitle="Recent trading days where volume was far above its own baseline."
      />

      {error && (
        <ErrorBanner title="Could not load volume spikes" message={error} />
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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block">
            <span className="label-caps mb-1 block">Analysis days</span>
            <input
              type="number"
              min="1"
              max="30"
              className="input-field"
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Threshold (x)</span>
            <input
              type="number"
              min="1"
              step="0.1"
              className="input-field"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Baseline days</span>
            <input
              type="number"
              min="10"
              max="60"
              className="input-field"
              value={baselineDays}
              onChange={(e) => setBaselineDays(e.target.value)}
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
          {data?.date ? `Data as of ${data.date} · ` : ""}
          {summary.showing ?? stocks.length} showing · threshold{" "}
          {parameters.volume_threshold || `${threshold}x`} ·{" "}
          {parameters.baseline_days || baselineDays}-day baseline ·{" "}
          {parameters.analysis_days || days}-day window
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
                  <th className="text-right">Spike Days</th>
                  <th className="text-right">Max Ratio</th>
                  <th className="text-right">Avg Ratio</th>
                  <th className="text-right">Baseline Vol</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {stocks.map((stock) => (
                  <tr key={stock.symbol}>
                    <td className="font-semibold number-mono">{stock.symbol}</td>
                    <td className="max-w-[220px] truncate text-secondary">
                      {stock.security_name}
                    </td>
                    <td className="text-right number-mono">
                      {formatPrice(stock.current_price)}
                    </td>
                    <td className="text-right number-mono">{stock.spike_count}</td>
                    <td className="text-right number-mono price-up">
                      {stock.max_spike_ratio?.toFixed(2)}x
                    </td>
                    <td className="text-right number-mono">
                      {stock.avg_spike_ratio?.toFixed(2)}x
                    </td>
                    <td className="text-right number-mono">
                      {formatNumber(stock.baseline_avg_volume)}
                    </td>
                    <td className="text-xs text-secondary">{stock.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={FiActivity}
            title="No volume spikes found"
            description="Try a lower threshold, a longer analysis window, or a different security type."
          />
        )}
      </div>
    </div>
  );
}
