"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiAlertTriangle, FiDownload, FiRefreshCw } from "react-icons/fi";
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

export default function SelfTradesClient({
  data,
  error,
  initialPreset,
  initialStartDate,
  initialEndDate,
  initialLimit,
  initialStockType,
  initialSector,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [preset, setPreset] = useState(initialPreset);
  const [showCustom, setShowCustom] = useState(initialPreset === "custom");
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [limit, setLimit] = useState(initialLimit);
  const [stockType, setStockType] = useState(initialStockType);
  const [sector, setSector] = useState(initialSector);

  const buildQuery = (overrides = {}) => {
    const nextPreset = overrides.preset ?? preset;
    const params = new URLSearchParams({
      preset: nextPreset,
      limit: String(overrides.limit ?? limit),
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
    startTransition(() => router.push(`/SelfTrades?${buildQuery(overrides)}`));

  const rows = data?.stocks || [];
  const names = data?.broker_names || {};

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiAlertTriangle}
        title="Possible Self-Trades"
        subtitle="Stocks ranked by same-broker buy/sell quantity. This is not evidence of a wash trade."
        actions={
          <button
            onClick={() =>
              downloadCsv(
                "self-trades",
                [
                  { label: "Symbol", key: "symbol" },
                  { label: "Self qty", key: "self_qty" },
                  { label: "Self %", key: "self_qty_pct" },
                  { label: "Self count", key: "self_count" },
                  { label: "Total qty", key: "total_qty" },
                ],
                rows
              )
            }
            className="btn-secondary flex items-center gap-2"
            disabled={!rows.length}
          >
            <FiDownload className="h-4 w-4" /> CSV
          </button>
        }
      />
      <BrokerNav />
      {error && <ErrorBanner title="Could not load self-trades" message={error} />}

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
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block"><span className="label-caps mb-1 block">Limit</span><input type="number" min="1" max="200" className="input-field" value={limit} onChange={(e) => setLimit(e.target.value)} /></label>
          <label className="block"><span className="label-caps mb-1 block">Sector</span><input className="input-field" placeholder="Any" value={sector} onChange={(e) => setSector(e.target.value)} /></label>
          <div className="flex items-end gap-2">
            <button className="btn-primary" onClick={() => push()}>Apply</button>
            <button className="btn-secondary flex items-center gap-2" onClick={() => { setLimit(50); setStockType("stock"); setSector(""); startTransition(() => router.push("/SelfTrades")); }}>
              <FiRefreshCw className="h-4 w-4" /> Reset
            </button>
          </div>
        </div>
        <p className="text-xs text-muted">{data?.date_range?.start} → {data?.date_range?.end} · {data?.label}</p>
      </div>

      <div className={`card overflow-hidden ${isPending ? "opacity-60" : ""}`}>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th className="text-right">Self Qty</th>
                  <th className="text-right">Self %</th>
                  <th className="text-right">Self Count</th>
                  <th className="text-right">Total Qty</th>
                  <th>Brokers involved</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.symbol}>
                    <td><Link href={`/BrokerHoldings?symbol=${row.symbol}`} className="font-semibold number-mono hover:underline">{row.symbol}</Link><p className="max-w-[180px] truncate text-xs text-muted">{row.security_name}</p></td>
                    <td className="text-right number-mono">{fmt(row.self_qty)}</td>
                    <td className="text-right number-mono">{row.self_qty_pct}%</td>
                    <td className="text-right number-mono">{row.self_count}</td>
                    <td className="text-right number-mono">{fmt(row.total_qty)}</td>
                    <td className="max-w-[260px] text-xs text-secondary">
                      {(row.brokers || []).map((broker) => (
                        <Link key={broker} href={`/BrokerAnalytics?broker=${broker}`} className="mr-2 number-mono hover:underline">
                          {names[broker] || `#${broker}`}
                        </Link>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={FiAlertTriangle} title="No self-trades found" description="Try a wider date range." />
        )}
      </div>
    </div>
  );
}
