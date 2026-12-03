"use client";
import React from "react";

/**
 * Grouped horizontal bars comparing quantity bought vs sold per broker.
 *
 * Rendered with plain HTML/CSS on purpose: the old ApexCharts version pulled a
 * ~570 KB chunk onto BrokerHoldings for a small, below-the-fold summary.
 */
const BrokerBarChart = ({ brokers = [], maxBrokers = 15 }) => {
  const rows = [...brokers]
    .sort((a, b) => Math.abs(b.net_qty) - Math.abs(a.net_qty))
    .slice(0, maxBrokers);

  if (rows.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-muted">
        No broker activity to chart for this range.
      </div>
    );
  }

  const max = Math.max(
    1,
    ...rows.map((row) =>
      Math.max(Number(row.bought_qty) || 0, Number(row.sold_qty) || 0)
    )
  );

  const formatQty = (value) =>
    Number(value || 0).toLocaleString("en-NP");

  return (
    <div
      role="img"
      aria-label="Top brokers by quantity bought and sold"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center gap-4 text-xs text-secondary">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-success)]" />
          Bought
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-danger)]" />
          Sold
        </span>
      </div>

      <div className="space-y-2.5">
        {rows.map((broker) => {
          const bought = Number(broker.bought_qty) || 0;
          const sold = Number(broker.sold_qty) || 0;
          return (
            <div
              key={broker.broker}
              className="grid grid-cols-[84px_1fr] items-center gap-3"
            >
              <span className="number-mono text-xs font-semibold text-secondary">
                #{broker.broker}
              </span>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--background-tertiary)]">
                    <div
                      className="h-full rounded-full bg-[var(--color-success)]"
                      style={{ width: `${(bought / max) * 100}%` }}
                    />
                  </div>
                  <span
                    className="number-mono w-16 shrink-0 text-right text-[11px] text-muted"
                    title={`Bought ${formatQty(bought)}`}
                  >
                    {formatQty(bought)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--background-tertiary)]">
                    <div
                      className="h-full rounded-full bg-[var(--color-danger)]"
                      style={{ width: `${(sold / max) * 100}%` }}
                    />
                  </div>
                  <span
                    className="number-mono w-16 shrink-0 text-right text-[11px] text-muted"
                    title={`Sold ${formatQty(sold)}`}
                  >
                    {formatQty(sold)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BrokerBarChart;
