"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiDownload, FiGlobe, FiSearch } from "react-icons/fi";
import PageHeader from "@/components/ui/PageHeader";
import ErrorBanner from "@/components/ui/ErrorBanner";
import EmptyState from "@/components/ui/EmptyState";
import { downloadCsv } from "@/app/lib/exportCsv";

const fmt = (value) =>
  value === null || value === undefined
    ? "—"
    : Number(value).toLocaleString("en-NP", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
const num = (value) =>
  value === null || value === undefined ? "—" : Number(value).toLocaleString("en-NP");

export default function CompareClient({ data, error, initialSymbols }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [symbols, setSymbols] = useState(initialSymbols || "");
  const rows = data?.stocks || [];
  const names = data?.broker_names || {};

  const apply = () => {
    if (!symbols.trim()) return;
    startTransition(() =>
      router.push(`/Compare?symbols=${encodeURIComponent(symbols.trim().toUpperCase())}`)
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiGlobe}
        title="Compare Stocks"
        subtitle="Price, change, volume and top broker net flow side by side."
        actions={
          <button
            className="btn-secondary flex items-center gap-2"
            disabled={!rows.length}
            onClick={() =>
              downloadCsv(
                "stock-compare",
                [
                  { label: "Symbol", key: "symbol" },
                  { label: "Close", key: "close_price" },
                  { label: "Change %", key: "change_percent" },
                  { label: "Volume", key: "volume" },
                  { label: "52W high", key: "fifty_two_weeks_high" },
                  { label: "52W low", key: "fifty_two_weeks_low" },
                ],
                rows
              )
            }
          >
            <FiDownload className="h-4 w-4" /> CSV
          </button>
        }
      />
      {error && <ErrorBanner title="Could not compare stocks" message={error} />}

      <div className="card-compact flex flex-wrap items-end gap-3">
        <label className="min-w-[280px] flex-1">
          <span className="label-caps mb-1 block">Symbols (2–4, comma-separated)</span>
          <input
            className="input-field uppercase"
            value={symbols}
            onChange={(e) => setSymbols(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && apply()}
            placeholder="NABIL,ADBL,SCB"
          />
        </label>
        <button className="btn-primary flex items-center gap-2" onClick={apply}>
          <FiSearch className="h-4 w-4" /> Compare
        </button>
        <span className="text-xs text-muted">
          Broker flow: {data?.date_range?.start} → {data?.date_range?.end}
        </span>
      </div>

      <div className={`card overflow-hidden ${isPending ? "opacity-60" : ""}`}>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th className="text-right">Close</th>
                  <th className="text-right">Change</th>
                  <th className="text-right">Volume</th>
                  <th className="text-right">52W Range</th>
                  <th>Top broker net flow</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.symbol}>
                    <td>
                      <Link href={`/Sharelist/${row.symbol}`} className="font-semibold number-mono hover:underline">{row.symbol}</Link>
                      <p className="max-w-[180px] truncate text-xs text-muted">{row.security_name}</p>
                    </td>
                    <td className="text-right number-mono">{fmt(row.close_price)}</td>
                    <td className={`text-right number-mono ${row.change_percent >= 0 ? "price-up" : "price-down"}`}>
                      {row.change_percent === null ? "—" : `${row.change_percent >= 0 ? "+" : ""}${row.change_percent}%`}
                    </td>
                    <td className="text-right number-mono">{num(row.volume)}</td>
                    <td className="text-right number-mono">{fmt(row.fifty_two_weeks_low)} – {fmt(row.fifty_two_weeks_high)}</td>
                    <td>
                      <div className="flex flex-wrap gap-2 text-xs">
                        {(row.top_broker_flow || []).map((flow) => (
                          <Link key={flow.broker} href={`/BrokerAnalytics?broker=${flow.broker}`} className="rounded bg-[var(--background-tertiary)] px-2 py-0.5 number-mono hover:underline">
                            {names[flow.broker] || `#${flow.broker}`}: {flow.net_qty > 0 ? "+" : ""}{num(flow.net_qty)}
                          </Link>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={FiGlobe} title="No comparison data" description="Enter 2–4 valid NEPSE symbols." />
        )}
      </div>
    </div>
  );
}
