"use client";
import React, { useEffect, useRef } from "react";
import {
  ColorType,
  createChart,
  CandlestickSeries,
} from "lightweight-charts";
import { useTheme } from "@/app/lib/ThemeContext";
import { chartTheme } from "@/app/lib/chartTheme";

const CandlestickChart = ({ data = [] }) => {
  const containerRef = useRef(null);
  const { theme } = useTheme();
  const palette = chartTheme(theme);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      width: container.clientWidth,
      height: 400,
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
      timeScale: {
        borderColor: palette.border,
        timeVisible: false,
      },
      crosshair: {
        vertLine: { color: palette.text, labelBackgroundColor: palette.accent },
        horzLine: { color: palette.text, labelBackgroundColor: palette.accent },
      },
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: palette.success,
      downColor: palette.danger,
      borderVisible: false,
      wickUpColor: palette.success,
      wickDownColor: palette.danger,
    });

    const byTime = new Map();

    for (const item of data) {
      const time = item.x instanceof Date
        ? item.x.toISOString().slice(0, 10)
        : String(item.x).slice(0, 10);
      const [open, high, low, close] = item.y || [];
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(time) ||
        [open, high, low, close].some((value) => !Number.isFinite(Number(value)))
      ) {
        continue;
      }
      byTime.set(time, {
        time,
        open: Number(open),
        high: Number(high),
        low: Number(low),
        close: Number(close),
      });
    }

    const points = [...byTime.values()].sort((a, b) =>
      a.time.localeCompare(b.time)
    );

    series.setData(points);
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

  return (
    <div
      ref={containerRef}
      className="h-[400px] w-full"
      role="img"
      aria-label="Candlestick price chart"
    />
  );
};

export default CandlestickChart;
