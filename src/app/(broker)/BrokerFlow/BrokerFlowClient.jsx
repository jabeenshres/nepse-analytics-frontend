"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiTrendingDown, FiTrendingUp } from "react-icons/fi";
import BrokerNav from "@/components/BrokerNav/BrokerNav";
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

function FlowTable({ title, rows, tone, names }) {
  return (
    <div className="card overflow-hidden">
      <h2 className="section-title px-5 py-4">{title}</h2>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="table-modern">
            <thead>
              <tr>
                <th>Symbol</th>
                <th className="text-right">Net Buyers</th>
                <th className="text-right">Net Sellers</th>
                <th className="text-right">B/S Ratio</th>
                <th className="text-right">Top 5 Net Buy</th>
                <th className="text-right">Total Net</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.symbol}>
                  <td>
                    <Link href={`/Sharelist/${row.symbol}`} className="font-semibold number-mono hover:underline">{row.symbol}</Link>
                    <p className="max-w-[180px] truncate text-xs text-muted">{row.security_name}</p>
                  </td>
                  <td className="text-right number-mono">{row.brokers_net_buying}</td>
                  <td className="text-right number-mono">{row.brokers_net_selling}</td>
                  <td className="text-right number-mono">{row.buyer_seller_ratio ?? "—"}</td>
                  <td className="text-right number-mono">{fmt(row.top5_net_buy_qty)}</td>
                  <td className={`text-right number-mono font-semibold ${tone}`}>{fmt(row.total_net_qty)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={tone === "price-up" ? FiTrendingUp : FiTrendingDown} title="No stocks found" description="Try a wider date range." />
      )}
    </div>
  );
}

export default function BrokerFlowClient({
  data,
  sectorData,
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
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [limit, setLimit] = useState(initialLimit);
  const [stockType, setStockType] = useState(initialStockType);
  const [sector, setSector] = useState(initialSector);

  const buildQuery = (overrides = {}) => {
    const params = new URLSearchParams({
      preset: overrides.preset ?? preset,
      limit: String(overrides.limit ?? limit),
      stock_type: overrides.stockType ?? stockType,
    });
    if ((overrides.preset ?? preset) === "custom") {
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
    startTransition(() => router.push(`/BrokerFlow?${buildQuery(overrides)}`));

  const accumulated = data?.accumulated || [];
  const distributed = data?.distributed || [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiTrendingUp}
        title="Stock Net-Flow Ranking"
        subtitle="Where brokers were net accumulating or distributing across the market."
        actions={
          <button
            onClick={() =>
              downloadCsv(
                "stock-flow",
                [
                  { label: "Symbol", key: "symbol" },
                  { label: "Net buyers", key: "brokers_net_buying" },
                  { label: "Net sellers", key: "brokers_net_selling" },
                  { label: "Top 5 net buy", key: "top5_net_buy_qty" },
                  { label: "Total net", key: "total_net_qty" },
                ],
                accumulated
              )
            }
            className="btn-secondary"
            disabled={!accumulated.length}
          >
            CSV
          </button>
        }
      />
      <BrokerNav />
      {error && <ErrorBanner title="Could not load stock flow" message={error} />}

      <div className="card-compact space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {["1d", "5d", "20d", "custom"].map((value) => (
            <button
              key={value}
              onClick={() => {
                setPreset(value);
                if (value !== "custom") push({ preset: value, startDate: "", endDate: "" });
              }}
              className={preset === value ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
            >
              {value === "custom" ? "Custom" : value}
            </button>
          ))}
        </div>
        {preset === "custom" && (
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="label-caps mb-1 block">Start</span>
              <input type="date" className="input-field" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </label>
            <label className="block">
              <span className="label-caps mb-1 block">End</span>
              <input type="date" className="input-field" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </label>
            <button className="btn-primary" onClick={() => push({ preset: "custom" })}>Apply</button>
          </div>
        )}
        <SecurityTypeFilter value={stockType} onChange={(value) => { setStockType(value); push({ stockType: value }); }} options={STOCK_TYPES} />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="label-caps mb-1 block">Limit per list</span>
            <input type="number" min="1" max="100" className="input-field" value={limit} onChange={(e) => setLimit(e.target.value)} />
          </label>
          <label className="block">
            <span className="label-caps mb-1 block">Sector</span>
            <input className="input-field" placeholder="Any" value={sector} onChange={(e) => setSector(e.target.value)} />
          </label>
          <div className="flex items-end">
            <button className="btn-primary" onClick={() => push()}>Apply</button>
          </div>
        </div>
        <p className="text-xs text-muted">{data?.date_range?.start} → {data?.date_range?.end} · {data?.preset_label}</p>
      </div>

      <div className={`grid gap-6 lg:grid-cols-2 ${isPending ? "opacity-60" : ""}`}>
        <FlowTable title="Most accumulated" rows={accumulated} tone="price-up" />
        <FlowTable title="Most distributed" rows={distributed} tone="price-down" />
      </div>

      <div className="card overflow-hidden">
        <h2 className="section-title px-5 py-4">Sector net flow</h2>
        {(sectorData?.sectors || []).length ? (
          <div className="overflow-x-auto">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Sector</th>
                  <th className="text-right">Bought</th>
                  <th className="text-right">Sold</th>
                  <th className="text-right">Net</th>
                  <th className="text-right">Turnover</th>
                </tr>
              </thead>
              <tbody>
                {sectorData.sectors.map((row) => (
                  <tr key={row.sector}>
                    <td className="font-semibold">{row.sector}</td>
                    <td className="text-right number-mono">{fmt(row.bought_qty)}</td>
                    <td className="text-right number-mono">{fmt(row.sold_qty)}</td>
                    <td className={`text-right number-mono ${row.net_qty >= 0 ? "price-up" : "price-down"}`}>{fmt(row.net_qty)}</td>
                    <td className="text-right number-mono">Rs. {fmt(row.turnover)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={FiTrendingUp} title="No sector data" description="Assign sectors to stocks to see this summary." />
        )}
      </div>
    </div>
  );
}
