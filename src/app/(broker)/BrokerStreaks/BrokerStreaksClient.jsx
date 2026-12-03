"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiActivity, FiDownload, FiRefreshCw, FiSearch } from "react-icons/fi";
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

const formatNumber = (value) =>
  value === null || value === undefined ? "—" : Number(value).toLocaleString("en-NP");
const formatPrice = (value) =>
  value === null || value === undefined
    ? "—"
    : Number(value).toLocaleString("en-NP", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

export default function BrokerStreaksClient({
  data,
  error,
  initialPreset,
  initialStartDate,
  initialEndDate,
  initialSide,
  initialMinStreak,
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
  const [side, setSide] = useState(initialSide);
  const [minStreak, setMinStreak] = useState(initialMinStreak);
  const [limit, setLimit] = useState(initialLimit);
  const [stockType, setStockType] = useState(initialStockType);
  const [sector, setSector] = useState(initialSector);

  const buildQuery = (overrides = {}) => {
    const params = new URLSearchParams({
      preset: overrides.preset ?? preset,
      side: overrides.side ?? side,
      min_streak: String(overrides.minStreak ?? minStreak),
      limit: String(overrides.limit ?? limit),
      stock_type: overrides.stockType ?? stockType,
    });
    const nextStart = overrides.startDate ?? startDate;
    const nextEnd = overrides.endDate ?? endDate;
    if ((overrides.preset ?? preset) === "custom") {
      if (nextStart) params.set("start_date", nextStart);
      if (nextEnd) params.set("end_date", nextEnd);
    }
    const nextSector = overrides.sector ?? sector;
    if (nextSector) params.set("sector", nextSector);
    return params.toString();
  };

  const push = (overrides = {}) =>
    startTransition(() => router.push(`/BrokerStreaks?${buildQuery(overrides)}`));

  const streaks = data?.streaks || [];
  const names = data?.broker_names || {};

  const exportRows = () =>
    downloadCsv(
      "broker-streaks",
      [
        { label: "Symbol", key: "symbol" },
        { label: "Broker", key: "broker" },
        { label: "Broker Name", value: (row) => names[row.broker] || "" },
        { label: "Streak Days", key: "streak_days" },
        { label: "Net Qty", key: "total_net_qty" },
        { label: "Avg Buy", key: "avg_buy_rate" },
        { label: "LTP", key: "current_price" },
      ],
      streaks
    );

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiActivity}
        title="Accumulation Streaks"
        subtitle="Consecutive most-recent trading days where a broker was a net buyer or seller."
        actions={
          <button onClick={exportRows} className="btn-secondary flex items-center gap-2" disabled={!streaks.length}>
            <FiDownload className="h-4 w-4" /> CSV
          </button>
        }
      />
      <BrokerNav />

      {error && <ErrorBanner title="Could not load streaks" message={error} />}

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
          onToggleCustom={() => {
            setPreset("custom");
            setShowCustom(true);
          }}
          onStartChange={setStartDate}
          onEndChange={setEndDate}
          onApplyCustom={() => push({ preset: "custom", startDate, endDate })}
        />
        <SecurityTypeFilter
          value={stockType}
          onChange={(value) => {
            setStockType(value);
            push({ stockType: value });
          }}
          options={STOCK_TYPES}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block">
            <span className="label-caps mb-1 block">Side</span>
            <select
              className="input-field"
              value={side}
              onChange={(e) => {
                setSide(e.target.value);
                push({ side: e.target.value });
              }}
            >
              <option value="buy">Net buying</option>
              <option value="sell">Net selling</option>
            </select>
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Min streak</span>
            <input type="number" min="1" className="input-field" value={minStreak} onChange={(e) => setMinStreak(e.target.value)} />
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Limit</span>
            <input type="number" min="1" max="200" className="input-field" value={limit} onChange={(e) => setLimit(e.target.value)} />
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Sector</span>
            <input className="input-field" placeholder="Any" value={sector} onChange={(e) => setSector(e.target.value)} />
          </label>
          <div className="flex items-end gap-2">
            <button onClick={() => push()} className="btn-primary flex items-center gap-2">
              <FiSearch className="h-4 w-4" /> Apply
            </button>
            <button
              onClick={() => {
                setSide("buy"); setMinStreak(3); setLimit(50); setStockType("stock"); setSector("");
                startTransition(() => router.push("/BrokerStreaks"));
              }}
              className="btn-secondary flex items-center gap-2"
            >
              <FiRefreshCw className="h-4 w-4" /> Reset
            </button>
          </div>
        </div>
        <p className="text-xs text-muted">
          {data?.date_range?.start} → {data?.date_range?.end} · {data?.trading_days ?? 0} trading days · minimum {data?.min_streak ?? minStreak}
        </p>
      </div>

      <div className={`card overflow-hidden ${isPending ? "opacity-60" : ""}`}>
        {streaks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Broker</th>
                  <th className="text-right">Streak</th>
                  <th className="text-right">Net Qty</th>
                  <th className="text-right">Avg Buy</th>
                  <th className="text-right">LTP</th>
                </tr>
              </thead>
              <tbody>
                {streaks.map((row) => (
                  <tr key={`${row.symbol}-${row.broker}`}>
                    <td>
                      <Link href={`/Sharelist/${row.symbol}`} className="font-semibold number-mono hover:underline">
                        {row.symbol}
                      </Link>
                      <p className="max-w-[180px] truncate text-xs text-muted">{row.security_name}</p>
                    </td>
                    <td>
                      <Link href={`/BrokerAnalytics?broker=${row.broker}`} className="number-mono hover:underline">
                        {names[row.broker] || `Broker ${row.broker}`}
                      </Link>
                    </td>
                    <td className="text-right font-semibold number-mono">{row.streak_days} days</td>
                    <td className={`text-right number-mono ${row.total_net_qty >= 0 ? "price-up" : "price-down"}`}>
                      {formatNumber(row.total_net_qty)}
                    </td>
                    <td className="text-right number-mono">{formatPrice(row.avg_buy_rate)}</td>
                    <td className="text-right number-mono">{formatPrice(row.current_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={FiActivity} title="No streaks found" description="Lower the minimum streak or widen the date range." />
        )}
      </div>
    </div>
  );
}
