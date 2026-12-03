"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FiActivity, FiBarChart2, FiDownload, FiTrendingUp } from "react-icons/fi";
import PageHeader from "@/components/ui/PageHeader";
import Tabs from "@/components/ui/Tabs";
import EmptyState from "@/components/ui/EmptyState";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { downloadCsv } from "@/app/lib/exportCsv";

const TABS = [
  { id: "turnover", label: "Turnover", icon: FiBarChart2 },
  { id: "volume", label: "Volume", icon: FiActivity },
  { id: "trades", label: "Trades", icon: FiTrendingUp },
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

export default function LeadersClient({ data, error }) {
  const [active, setActive] = useState("turnover");

  const rows = useMemo(() => {
    const key =
      active === "turnover"
        ? "total_traded_value"
        : active === "volume"
        ? "total_traded_quantity"
        : "total_trades";
    return (data?.results || [])
      .map((stock) => ({ ...stock, quote: stock.data?.[0] }))
      .filter((stock) => stock.quote)
      .sort((a, b) => Number(b.quote[key] || 0) - Number(a.quote[key] || 0))
      .slice(0, 25);
  }, [data, active]);

  const metricLabel =
    active === "turnover" ? "Turnover" : active === "volume" ? "Volume" : "Trades";

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiTrendingUp}
        title="Market Leaders"
        subtitle="Top stocks by turnover, volume and number of trades on the latest session."
        actions={
          <button
            className="btn-secondary flex items-center gap-2"
            disabled={!rows.length}
            onClick={() =>
              downloadCsv(
                `leaders-${active}`,
                [
                  { label: "Symbol", key: "symbol" },
                  { label: "Company", key: "security_name" },
                  { label: "Close", value: (row) => row.quote.close_price },
                  { label: metricLabel, value: (row) => row.quote[active === "turnover" ? "total_traded_value" : active === "volume" ? "total_traded_quantity" : "total_trades"] },
                  { label: "Change %", key: "percentage_change" },
                ],
                rows
              )
            }
          >
            <FiDownload className="h-4 w-4" /> CSV
          </button>
        }
      />
      {error && <ErrorBanner title="Could not load leaders" message={error} />}
      <Tabs items={TABS} active={active} onChange={setActive} />

      <div className="card overflow-hidden">
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Symbol</th>
                  <th>Company</th>
                  <th className="text-right">Close</th>
                  <th className="text-right">{metricLabel}</th>
                  <th className="text-right">Change %</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((stock, index) => {
                  const change = stock.percentage_change ?? stock.quote.percentage_change;
                  return (
                    <tr key={stock.symbol}>
                      <td className="number-mono text-muted">{index + 1}</td>
                      <td>
                        <Link href={`/Sharelist/${stock.symbol}`} className="font-semibold number-mono hover:underline">
                          {stock.symbol}
                        </Link>
                      </td>
                      <td className="max-w-[220px] truncate text-secondary">{stock.security_name}</td>
                      <td className="text-right number-mono">{formatPrice(stock.quote.close_price)}</td>
                      <td className="text-right number-mono">
                        {active === "turnover"
                          ? `Rs. ${formatNumber(stock.quote.total_traded_value)}`
                          : formatNumber(stock.quote[active === "volume" ? "total_traded_quantity" : "total_trades"])}
                      </td>
                      <td className={`text-right number-mono ${change >= 0 ? "price-up" : "price-down"}`}>
                        {change === null || change === undefined
                          ? "—"
                          : `${change >= 0 ? "+" : ""}${Number(change).toFixed(2)}%`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={FiTrendingUp} title="No leaders found" description="No latest stock data is available." />
        )}
      </div>
    </div>
  );
}
