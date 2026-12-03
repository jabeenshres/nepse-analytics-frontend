"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiGrid, FiRefreshCw } from "react-icons/fi";
import BrokerNav from "@/components/BrokerNav/BrokerNav";
import DatePresets from "@/components/DatePresets/DatePresets";
import PageHeader from "@/components/ui/PageHeader";
import ErrorBanner from "@/components/ui/ErrorBanner";
import EmptyState from "@/components/ui/EmptyState";
import SecurityTypeFilter from "@/components/ui/SecurityTypeFilter";
import { downloadCsv } from "@/app/lib/exportCsv";

const STOCK_TYPES = [
  { value: "stock", label: "Stocks" },
  { value: "mutual_fund", label: "Mutual Funds" },
  { value: "debenture", label: "Debentures" },
  { value: "all", label: "All Types" },
];

const fmt = (value) =>
  value === null || value === undefined ? "—" : Number(value).toLocaleString("en-NP");

export default function BrokerMatrixClient({
  data,
  error,
  initialPreset,
  initialStartDate,
  initialEndDate,
  initialN,
  initialM,
  initialStockType,
  initialSector,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [preset, setPreset] = useState(initialPreset);
  const [showCustom, setShowCustom] = useState(initialPreset === "custom");
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [n, setN] = useState(initialN);
  const [m, setM] = useState(initialM);
  const [stockType, setStockType] = useState(initialStockType);
  const [sector, setSector] = useState(initialSector);

  const buildQuery = (overrides = {}) => {
    const nextPreset = overrides.preset ?? preset;
    const params = new URLSearchParams({
      preset: nextPreset,
      n: String(overrides.n ?? n),
      m: String(overrides.m ?? m),
      stock_type: overrides.stockType ?? stockType,
    });
    if (nextPreset === "custom") {
      const nextStart = overrides.startDate ?? startDate;
      const nextEnd = overrides.endDate ?? endDate;
      if (nextStart) params.set("start_date", nextStart);
      if (nextEnd) params.set("end_date", nextEnd);
    }
    const nextSector = overrides.sector ?? sector;
    if (nextSector) params.set("sector", nextSector);
    return params.toString();
  };
  const push = (overrides = {}) =>
    startTransition(() => router.push(`/BrokerMatrix?${buildQuery(overrides)}`));

  const brokers = data?.brokers || [];
  const stocks = data?.stocks || [];
  const matrix = data?.matrix || [];
  const names = data?.broker_names || {};
  let maxAbs = 1;
  for (const row of matrix) {
    for (const value of Object.values(row.net || {})) {
      maxAbs = Math.max(maxAbs, Math.abs(Number(value) || 0));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiGrid}
        title="Broker × Stock Heatmap"
        subtitle="Net quantity by the most active brokers and stocks."
        actions={
          <button
            className="btn-secondary"
            disabled={!matrix.length}
            onClick={() =>
              downloadCsv(
                "broker-stock-matrix",
                [
                  { label: "Stock", key: "symbol" },
                  ...brokers.map((broker) => ({
                    label: `Broker ${broker.broker}`,
                    value: (row) => row.net?.[String(broker.broker)] ?? "",
                  })),
                ],
                matrix
              )
            }
          >
            CSV
          </button>
        }
      />
      <BrokerNav />
      {error && <ErrorBanner title="Could not load matrix" message={error} />}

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
        <SecurityTypeFilter value={stockType} onChange={(value) => { setStockType(value); push({ stockType: value }); }} options={STOCK_TYPES} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block"><span className="label-caps mb-1 block">Brokers (N)</span><input type="number" min="1" max="30" className="input-field" value={n} onChange={(e) => setN(e.target.value)} /></label>
          <label className="block"><span className="label-caps mb-1 block">Stocks (M)</span><input type="number" min="1" max="30" className="input-field" value={m} onChange={(e) => setM(e.target.value)} /></label>
          <label className="block"><span className="label-caps mb-1 block">Sector</span><input className="input-field" placeholder="Any" value={sector} onChange={(e) => setSector(e.target.value)} /></label>
          <div className="flex items-end gap-2 lg:col-span-2">
            <button className="btn-primary" onClick={() => push()}>Apply</button>
            <button className="btn-secondary flex items-center gap-2" onClick={() => { setN(10); setM(10); setStockType("stock"); setSector(""); startTransition(() => router.push("/BrokerMatrix")); }}>
              <FiRefreshCw className="h-4 w-4" /> Reset
            </button>
          </div>
        </div>
        <p className="text-xs text-muted">{data?.date_range?.start} → {data?.date_range?.end} · {brokers.length} brokers × {stocks.length} stocks</p>
      </div>

      <div className={`card overflow-hidden ${isPending ? "opacity-60" : ""}`}>
        {matrix.length && brokers.length ? (
          <div className="overflow-x-auto">
            <table className="table-modern">
              <thead>
                <tr>
                  <th className="sticky left-0 bg-[var(--background-secondary)]">Stock</th>
                  {brokers.map((broker) => (
                    <th key={broker.broker} className="text-right">
                      <Link href={`/BrokerAnalytics?broker=${broker.broker}`} className="hover:underline">
                        {names[broker.broker] || `#${broker.broker}`}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row) => (
                  <tr key={row.symbol}>
                    <td className="sticky left-0 bg-[var(--background-secondary)]">
                      <Link href={`/BrokerHoldings?symbol=${row.symbol}`} className="font-semibold number-mono hover:underline">{row.symbol}</Link>
                    </td>
                    {brokers.map((broker) => {
                      const value = Number(row.net?.[String(broker.broker)] || 0);
                      const alpha = Math.min(Math.abs(value) / maxAbs, 1) * 0.55;
                      const background = value > 0
                        ? `rgba(22, 163, 74, ${alpha})`
                        : value < 0
                        ? `rgba(220, 38, 38, ${alpha})`
                        : "transparent";
                      return (
                        <td key={broker.broker} className="text-right number-mono" style={{ background }}>
                          {value === 0 ? "—" : fmt(value)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={FiGrid} title="No matrix data" description="Widen the date range or change the filters." />
        )}
      </div>
    </div>
  );
}
