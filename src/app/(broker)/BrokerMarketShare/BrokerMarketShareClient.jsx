"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FiPieChart, FiRefreshCw } from "react-icons/fi";
import BrokerNav from "@/components/BrokerNav/BrokerNav";
import DatePresets from "@/components/DatePresets/DatePresets";
import PageHeader from "@/components/ui/PageHeader";
import ErrorBanner from "@/components/ui/ErrorBanner";
import EmptyState from "@/components/ui/EmptyState";

const COLORS = ["#2563eb", "#16a34a", "#d97706", "#dc2626", "#7c3aed", "#0891b2", "#be185d", "#4d7c0f", "#a16207", "#475569"];

export default function BrokerMarketShareClient({
  data,
  error,
  initialPreset,
  initialStartDate,
  initialEndDate,
  initialGranularity,
  initialTop,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [preset, setPreset] = useState(initialPreset);
  const [showCustom, setShowCustom] = useState(initialPreset === "custom");
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [granularity, setGranularity] = useState(initialGranularity);
  const [top, setTop] = useState(initialTop);

  const buildQuery = (overrides = {}) => {
    const nextPreset = overrides.preset ?? preset;
    const params = new URLSearchParams({
      preset: nextPreset,
      granularity: overrides.granularity ?? granularity,
      top: String(overrides.top ?? top),
    });
    if (nextPreset === "custom") {
      const nextStart = overrides.startDate ?? startDate;
      const nextEnd = overrides.endDate ?? endDate;
      if (nextStart) params.set("start_date", nextStart);
      if (nextEnd) params.set("end_date", nextEnd);
    }
    return params.toString();
  };
  const push = (overrides = {}) =>
    startTransition(() => router.push(`/BrokerMarketShare?${buildQuery(overrides)}`));

  const periods = data?.periods || [];
  const series = data?.series || [];
  const names = data?.broker_names || {};
  const width = 800;
  const height = 260;
  const xFor = (index) => (periods.length <= 1 ? 40 : 40 + (index / (periods.length - 1)) * (width - 60));
  const yFor = (value) => 20 + (1 - value / 100) * (height - 40);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiPieChart}
        title="Broker Market Share"
        subtitle="Each broker's share of total market turnover over time."
      />
      <BrokerNav />
      {error && <ErrorBanner title="Could not load market share" message={error} />}

      <div className="card-compact space-y-3">
        <DatePresets
          preset={preset}
          showCustom={showCustom}
          startDate={startDate}
          endDate={endDate}
          onSelectPreset={(value) => {
            setPreset(value);
            setShowCustom(value === "custom");
            if (value !== "custom") push({ preset: value, startDate: "", endDate: "" });
          }}
          onToggleCustom={() => { setPreset("custom"); setShowCustom(true); }}
          onStartChange={setStartDate}
          onEndChange={setEndDate}
          onApplyCustom={() => push({ preset: "custom" })}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="label-caps mb-1 block">Granularity</span>
            <select className="input-field" value={granularity} onChange={(e) => { setGranularity(e.target.value); push({ granularity: e.target.value }); }}>
              <option value="day">Daily</option>
              <option value="week">Weekly</option>
            </select>
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Top brokers</span>
            <input type="number" min="1" max="30" className="input-field" value={top} onChange={(e) => setTop(e.target.value)} />
          </label>
          <div className="flex items-end gap-2">
            <button className="btn-primary" onClick={() => push()}>Apply</button>
            <button className="btn-secondary flex items-center gap-2" onClick={() => { setGranularity("day"); setTop(10); startTransition(() => router.push("/BrokerMarketShare")); }}>
              <FiRefreshCw className="h-4 w-4" /> Reset
            </button>
          </div>
        </div>
        <p className="text-xs text-muted">{data?.date_range?.start} → {data?.date_range?.end} · {periods.length} {granularity} periods</p>
      </div>

      {series.length ? (
        <div className={`card-pad ${isPending ? "opacity-60" : ""}`}>
          <div className="mb-4 flex flex-wrap gap-4 text-xs text-secondary">
            {series.map((item, index) => (
              <span key={item.broker} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                {names[item.broker] || `Broker ${item.broker}`}
              </span>
            ))}
          </div>
          <div className="overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="h-72 w-full min-w-[640px]" role="img" aria-label="Broker market share trend">
              {[0, 25, 50, 75, 100].map((value) => (
                <g key={value}>
                  <line x1="40" x2={width - 20} y1={yFor(value)} y2={yFor(value)} stroke="var(--border-color-light)" strokeWidth="1" />
                  <text x="4" y={yFor(value) + 4} fontSize="10" fill="var(--foreground-muted)">{value}%</text>
                </g>
              ))}
              {series.map((item, index) => {
                const points = item.values
                  .map((value, valueIndex) => `${xFor(valueIndex)},${yFor(Number(value) || 0)}`)
                  .join(" ");
                return (
                  <polyline
                    key={item.broker}
                    points={points}
                    fill="none"
                    stroke={COLORS[index % COLORS.length]}
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
              {periods.map((period, index) => (
                index % Math.ceil(periods.length / 8) === 0 ? (
                  <text key={period} x={xFor(index)} y={height - 4} fontSize="9" textAnchor="middle" fill="var(--foreground-muted)">{period}</text>
                ) : null
              ))}
            </svg>
          </div>
        </div>
      ) : (
        <div className="card">
          <EmptyState icon={FiPieChart} title="No market-share data" description="Try a wider date range." />
        </div>
      )}
    </div>
  );
}
