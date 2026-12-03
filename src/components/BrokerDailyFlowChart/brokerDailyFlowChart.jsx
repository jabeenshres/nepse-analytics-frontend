"use client";

import { useEffect, useRef } from "react";
import {
  ColorType,
  createChart,
  HistogramSeries,
  LineSeries,
} from "lightweight-charts";
import { useTheme } from "@/app/lib/ThemeContext";
import { chartTheme } from "@/app/lib/chartTheme";

/**
 * Daily broker net-quantity bars plus a cumulative net line.
 *
 * Bars are green when the broker was a net buyer and red when a net seller.
 * The cumulative line starts at zero for the selected range.
 */
export default function BrokerDailyFlowChart({ data = [] }) {
  const containerRef = useRef(null);
  const { theme } = useTheme();
  const palette = chartTheme(theme);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const byDate = new Map();
    for (const point of data) {
      const time = String(point?.date || "").slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(time)) continue;
      const value = Number(point.net_qty);
      if (!Number.isFinite(value)) continue;
      byDate.set(time, value);
    }

    const rows = [...byDate.entries()]
      .map(([time, value]) => ({ time, value }))
      .sort((a, b) => a.time.localeCompare(b.time));

    if (rows.length === 0) return;

    const chart = createChart(container, {
      width: container.clientWidth,
      height: 260,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: palette.text,
        fontFamily: "inherit",
      },
      grid: {
        vertLines: { color: palette.grid },
        horzLines: { color: palette.grid },
      },
      rightPriceScale: {
        borderColor: palette.border,
        scaleMargins: { top: 0.15, bottom: 0.15 },
      },
      leftPriceScale: {
        borderColor: palette.border,
        visible: true,
        scaleMargins: { top: 0.15, bottom: 0.15 },
      },
      timeScale: {
        borderColor: palette.border,
        timeVisible: false,
      },
      crosshair: {
        vertLine: { color: palette.text, labelBackgroundColor: palette.accent },
        horzLine: { color: palette.text, labelBackgroundColor: palette.accent },
      },
    });

    const histogram = chart.addSeries(HistogramSeries, {
      priceLineVisible: false,
      lastValueVisible: false,
      priceFormat: { type: "volume" },
    });

    let cumulative = 0;
    const bars = rows.map((row) => ({
      time: row.time,
      value: row.value,
      color: row.value >= 0 ? palette.success : palette.danger,
    }));

    histogram.setData(bars);

    const line = chart.addSeries(LineSeries, {
      color: palette.accent,
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      priceScaleId: "left",
    });

    line.setData(
      rows.map((row) => {
        cumulative += row.value;
        return { time: row.time, value: cumulative };
      })
    );

    chart.timeScale().fitContent();

    const observer = new ResizeObserver(() => {
      chart.applyOptions({ width: container.clientWidth });
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.remove();
    };
  }, [data, palette]);

  if (!data?.length) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted">
        No daily broker activity in this range.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-xs text-secondary">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-success)]" />
          Net buy
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-danger)]" />
          Net sell
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-accent)]" />
          Cumulative net
        </span>
        <span className="text-[11px] text-muted">
          Left axis: cumulative · right axis: daily
        </span>
      </div>
      <div
        ref={containerRef}
        className="h-[260px] w-full"
        role="img"
        aria-label="Daily broker net quantity and cumulative net"
      />
    </div>
  );
}
