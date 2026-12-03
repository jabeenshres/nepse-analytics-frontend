"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiDownload, FiFilter, FiRefreshCw } from "react-icons/fi";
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

const SORTS = [
  { value: "top3", label: "Top 3 buyer share" },
  { value: "top1_buyer", label: "Top buyer share" },
  { value: "top1_seller", label: "Top seller share" },
  { value: "hhi", label: "Buyer HHI" },
  { value: "net5", label: "Top 5 net buy" },
  { value: "turnover", label: "Turnover" },
];

const fmt = (value, digits = 2) =>
  value === null || value === undefined
    ? "—"
    : Number(value).toLocaleString("en-NP", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });

export default function BrokerConcentrationClient({
  data,
  error,
  initialPreset,
  initialStartDate,
  initialEndDate,
  initialSort,
  initialMinTurnover,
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
  const [sort, setSort] = useState(initialSort);
  const [minTurnover, setMinTurnover] = useState(initialMinTurnover);
  const [limit, setLimit] = useState(initialLimit);
  const [stockType, setStockType] = useState(initialStockType);
  const [sector, setSector] = useState(initialSector);

  const buildQuery = (overrides = {}) => {
    const nextPreset = overrides.preset ?? preset;
    const params = new URLSearchParams({
      preset: nextPreset,
      sort: overrides.sort ?? sort,
      min_turnover: String(overrides.minTurnover ?? minTurnover),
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
    startTransition(() => router.push(`/BrokerConcentration?${buildQuery(overrides)}`));

  const rows = data?.stocks || [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiFilter}
        title="Broker Concentration"
        subtitle="How concentrated each stock's buying and selling was."
        actions={
          <button
            onClick={() =>
              downloadCsv(
                "broker-concentration",
                [
                  { label: "Symbol", key: "symbol" },
                  { label: "Top1 buyer %", key: "top1_buyer_share_pct" },
                  { label: "Top3 buyer %", key: "top3_buyer_share_pct" },
                  { label: "Top1 seller %", key: "top1_seller_share_pct" },
                  { label: "Buyer HHI", key: "buyer_hhi" },
                  { label: "Top5 net buy qty", key: "top5_net_buy_qty" },
                  { label: "Turnover", key: "turnover" },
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
      {error && <ErrorBanner title="Could not load concentration" message={error} />}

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
          onApplyCustom={() => push({ preset: "custom" })}
        />
        <SecurityTypeFilter value={stockType} onChange={(value) => { setStockType(value); push({ stockType: value }); }} options={STOCK_TYPES} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block">
            <span className="label-caps mb-1 block">Sort</span>
            <select className="input-field" value={sort} onChange={(e) => { setSort(e.target.value); push({ sort: e.target.value }); }}>
              {SORTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Min turnover (Rs.)</span>
            <input type="number" min="0" className="input-field" value={minTurnover} onChange={(e) => setMinTurnover(e.target.value)} />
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
            <button onClick={() => push()} className="btn-primary">Apply</button>
            <button
              onClick={() => {
                setSort("top3"); setMinTurnover(0); setLimit(50); setStockType("stock"); setSector("");
                startTransition(() => router.push("/BrokerConcentration"));
              }}
              className="btn-secondary"
            >
              <FiRefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>
        <p className="text-xs text-muted">{data?.date_range?.start} → {data?.date_range?.end} · {data?.count ?? rows.length} stocks</p>
      </div>

      <div className={`card overflow-hidden ${isPending ? "opacity-60" : ""}`}>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th className="text-right">Top 1 Buyer</th>
                  <th className="text-right">Top 3 Buyers</th>
                  <th className="text-right">Top 1 Seller</th>
                  <th className="text-right">Buyer HHI</th>
                  <th className="text-right">Top 5 Net Buy</th>
                  <th className="text-right">Turnover</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.symbol}>
                    <td>
                      <Link href={`/BrokerHoldings?symbol=${row.symbol}`} className="font-semibold number-mono hover:underline">{row.symbol}</Link>
                      <p className="max-w-[180px] truncate text-xs text-muted">{row.security_name}</p>
                    </td>
                    <td className="text-right number-mono">{fmt(row.top1_buyer_share_pct)}%</td>
                    <td className="text-right number-mono">{fmt(row.top3_buyer_share_pct)}%</td>
                    <td className="text-right number-mono">{fmt(row.top1_seller_share_pct)}%</td>
                    <td className="text-right number-mono">{fmt(row.buyer_hhi, 0)}</td>
                    <td className="text-right number-mono">{fmt(row.top5_net_buy_qty, 0)}</td>
                    <td className="text-right number-mono">Rs. {fmt(row.turnover, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={FiFilter} title="No concentration rows" description="Lower the minimum turnover or widen the range." />
        )}
      </div>
    </div>
  );
}
