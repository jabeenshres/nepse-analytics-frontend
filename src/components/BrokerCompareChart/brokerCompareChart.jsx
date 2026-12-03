"use client";

import { useEffect, useRef } from "react";
import { ColorType, createChart, LineSeries } from "lightweight-charts";
import { useTheme } from "@/app/lib/ThemeContext";
import { chartTheme } from "@/app/lib/chartTheme";

const COLORS = ["#2563eb", "#16a34a", "#d97706", "#dc2626"];

export default function BrokerCompareChart({ brokers = [], daily = {}, names = {} }) {
  const containerRef = useRef(null);
  const { theme } = useTheme();
  const palette = chartTheme(theme);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !brokers.length) return;

    const chart = createChart(container, {
      width: container.clientWidth,
      height: 320,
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
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: { borderColor: palette.border, timeVisible: false },
      crosshair: {
        vertLine: { color: palette.text, labelBackgroundColor: palette.accent },
        horzLine: { color: palette.text, labelBackgroundColor: palette.accent },
      },
    });

    brokers.forEach((broker, index) => {
      const color = COLORS[index % COLORS.length];
      const series = chart.addSeries(LineSeries, {
        color,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      const rows = (daily[String(broker)] || [])
        .map((row) => ({
          time: String(row.date).slice(0, 10),
          value: Number(row.net_qty),
        }))
        .filter(
          (row) =>
            /^\d{4}-\d{2}-\d{2}$/.test(row.time) && Number.isFinite(row.value)
        )
        .sort((a, b) => a.time.localeCompare(b.time));
      series.setData(rows);
    });

    chart.timeScale().fitContent();
    const observer = new ResizeObserver(() => {
      chart.applyOptions({ width: container.clientWidth });
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      chart.remove();
    };
  }, [brokers, daily, palette, names]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-4 text-xs text-secondary">
        {brokers.map((broker, index) => (
          <span key={broker} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: COLORS[index % COLORS.length] }}
            />
            {names?.[broker] || `Broker ${broker}`}
          </span>
        ))}
      </div>
      <div ref={containerRef} className="h-80 w-full" role="img" aria-label="Broker daily net flow comparison" />
    </div>
  );
}
