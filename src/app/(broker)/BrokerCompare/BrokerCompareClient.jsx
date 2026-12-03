"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { FiDownload, FiRefreshCw, FiUsers } from "react-icons/fi";
import BrokerNav from "@/components/BrokerNav/BrokerNav";
import DatePresets from "@/components/DatePresets/DatePresets";
import PageHeader from "@/components/ui/PageHeader";
import ErrorBanner from "@/components/ui/ErrorBanner";
import EmptyState from "@/components/ui/EmptyState";
import { downloadCsv } from "@/app/lib/exportCsv";

const BrokerCompareChart = dynamic(
  () => import("@/components/BrokerCompareChart/brokerCompareChart"),
  { ssr: false, loading: () => <div className="h-80 skeleton" /> }
);

const fmt = (value) =>
  value === null || value === undefined ? "—" : Number(value).toLocaleString("en-NP");

export default function BrokerCompareClient({
  data,
  directory,
  error,
  initialBrokers,
  initialPreset,
  initialStartDate,
  initialEndDate,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useState(
    initialBrokers
      ? initialBrokers.split(",").map((value) => parseInt(value, 10)).filter(Number.isFinite)
      : []
  );
  const [preset, setPreset] = useState(initialPreset);
  const [showCustom, setShowCustom] = useState(initialPreset === "custom");
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);

  const buildQuery = (overrides = {}) => {
    const nextPreset = overrides.preset ?? preset;
    const params = new URLSearchParams({
      brokers: (overrides.selected ?? selected).join(","),
      preset: nextPreset,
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
    startTransition(() => router.push(`/BrokerCompare?${buildQuery(overrides)}`));

  const toggle = (number) => {
    setSelected((current) => {
      if (current.includes(number)) return current.filter((value) => value !== number);
      if (current.length >= 4) return current;
      return [...current, number];
    });
  };

  const names = data?.broker_names || {};
  const summary = data?.brokers || [];
  const common = data?.common_stocks || [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiUsers}
        title="Broker Comparison"
        subtitle="Compare two to four brokers over the same day range."
        actions={
          <button
            onClick={() =>
              downloadCsv(
                "broker-compare",
                [
                  { label: "Broker", key: "broker" },
                  { label: "Turnover", key: "turnover" },
                  { label: "Bought qty", key: "bought_qty" },
                  { label: "Sold qty", key: "sold_qty" },
                  { label: "Net qty", key: "net_qty" },
                  { label: "Stocks", key: "stocks_traded" },
                ],
                summary
              )
            }
            className="btn-secondary flex items-center gap-2"
            disabled={!summary.length}
          >
            <FiDownload className="h-4 w-4" /> CSV
          </button>
        }
      />
      <BrokerNav />
      {error && <ErrorBanner title="Could not compare brokers" message={error} />}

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
        <div>
          <p className="label-caps mb-2">Choose 2–4 brokers</p>
          <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
            {directory.map((broker) => {
              const active = selected.includes(broker.number);
              return (
                <button
                  key={broker.number}
                  type="button"
                  onClick={() => toggle(broker.number)}
                  className={`rounded-lg border px-3 py-1.5 text-left text-xs ${
                    active
                      ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-accent"
                      : "border-[var(--border-color)] bg-[var(--background-secondary)] text-secondary"
                  }`}
                >
                  <span className="font-semibold number-mono">{broker.number}</span>{" "}
                  {broker.name}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-primary" onClick={() => push()} disabled={selected.length < 2 || selected.length > 4}>
            Compare
          </button>
          <button
            className="btn-secondary flex items-center gap-2"
            onClick={() => { setSelected([]); startTransition(() => router.push("/BrokerCompare")); }}
          >
            <FiRefreshCw className="h-4 w-4" /> Reset
          </button>
          <span className="text-xs text-muted">{selected.length} selected · {data?.date_range?.start} → {data?.date_range?.end}</span>
        </div>
      </div>

      {summary.length > 0 && (
        <>
          <div className={`card overflow-hidden ${isPending ? "opacity-60" : ""}`}>
            <div className="overflow-x-auto">
              <table className="table-modern">
                <thead>
                  <tr>
                    <th>Broker</th>
                    <th className="text-right">Turnover</th>
                    <th className="text-right">Bought</th>
                    <th className="text-right">Sold</th>
                    <th className="text-right">Net</th>
                    <th className="text-right">Stocks</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.map((row) => (
                    <tr key={row.broker}>
                      <td className="font-semibold">{names[row.broker] || `Broker ${row.broker}`}</td>
                      <td className="text-right number-mono">Rs. {fmt(row.turnover)}</td>
                      <td className="text-right number-mono">{fmt(row.bought_qty)}</td>
                      <td className="text-right number-mono">{fmt(row.sold_qty)}</td>
                      <td className={`text-right number-mono ${row.net_qty >= 0 ? "price-up" : "price-down"}`}>{fmt(row.net_qty)}</td>
                      <td className="text-right number-mono">{row.stocks_traded}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card-compact">
            <h2 className="section-title mb-3">Daily net-flow</h2>
            <BrokerCompareChart brokers={selected} daily={data?.daily || {}} names={names} />
          </div>

          <div className="card overflow-hidden">
            <h2 className="section-title px-5 py-4">Common stocks</h2>
            {common.length ? (
              <div className="overflow-x-auto">
                <table className="table-modern">
                  <thead>
                    <tr>
                      <th>Symbol</th>
                      {selected.map((broker) => <th key={broker} className="text-right">{names[broker] || `Broker ${broker}`}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {common.map((row) => (
                      <tr key={row.symbol}>
                        <td><Link href={`/BrokerHoldings?symbol=${row.symbol}`} className="font-semibold number-mono hover:underline">{row.symbol}</Link></td>
                        {selected.map((broker) => {
                          const value = row.net_by_broker?.[String(broker)];
                          return (
                            <td key={broker} className={`text-right number-mono ${value > 0 ? "price-up" : value < 0 ? "price-down" : ""}`}>
                              {value === undefined ? "—" : fmt(value)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={FiUsers} title="No common stocks" description="These brokers did not both trade the same stock in this range." />
            )}
          </div>
        </>
      )}
    </div>
  );
}
