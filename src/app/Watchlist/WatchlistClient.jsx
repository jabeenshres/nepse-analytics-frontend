"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiList, FiTrash2 } from "react-icons/fi";
import PageHeader from "@/components/ui/PageHeader";
import ErrorBanner from "@/components/ui/ErrorBanner";
import EmptyState from "@/components/ui/EmptyState";

const fmt = (value) =>
  value === null || value === undefined
    ? "—"
    : Number(value).toLocaleString("en-NP", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

export default function WatchlistClient({ entries, prices, alerts = [], priceDate, error }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  const remove = async (id) => {
    setMessage("");
    try {
      const response = await fetch(`/api/watchlist/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not remove stock.");
      }
      startTransition(() => router.refresh());
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiList}
        title="Watchlist"
        subtitle="Saved stocks with the latest close, change and volume."
      />
      {error && <ErrorBanner title="Could not load watchlist" message={error} />}
      {message && <div className="card-compact text-sm text-[var(--color-danger)]">{message}</div>}

      {alerts.length > 0 && (
        <div className="card-pad">
          <h2 className="section-title mb-3">Alerts</h2>
          <ul className="space-y-2 text-sm">
            {alerts.map((alert) => (
              <li key={alert.id} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-warning)]" />
                <span className="text-secondary">
                  {alert.message}
                  <span className="ml-2 text-xs text-muted">{alert.alert_date}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={`card overflow-hidden ${isPending ? "opacity-60" : ""}`}>
        {entries.length ? (
          <div className="overflow-x-auto">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Company</th>
                  <th className="text-right">LTP</th>
                  <th className="text-right">Change</th>
                  <th className="text-right">Volume</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const quote = prices[entry.stock_symbol] || {};
                  return (
                    <tr key={entry.id}>
                      <td>
                        <Link href={`/Sharelist/${entry.stock_symbol}`} className="font-semibold number-mono hover:underline">
                          {entry.stock_symbol}
                        </Link>
                      </td>
                      <td className="max-w-[220px] truncate text-secondary">{entry.stock_name}</td>
                      <td className="text-right number-mono">{fmt(quote.close)}</td>
                      <td className={`text-right number-mono ${quote.change >= 0 ? "price-up" : "price-down"}`}>
                        {quote.change === null || quote.change === undefined
                          ? "—"
                          : `${quote.change >= 0 ? "+" : ""}${Number(quote.change).toFixed(2)}%`}
                      </td>
                      <td className="text-right number-mono">{fmt(quote.volume)}</td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => remove(entry.id)}
                          className="btn-icon text-[var(--color-danger)]"
                          aria-label={`Remove ${entry.stock_symbol}`}
                        >
                          <FiTrash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={FiList} title="Watchlist is empty" description="Use the star on the Stock Prices table to add stocks." />
        )}
      </div>
      {priceDate && <p className="text-xs text-muted">Prices as of {priceDate}</p>}
    </div>
  );
}
