"use client";
import React, { useEffect, useMemo, useRef } from "react";
import {
  ColorType,
  createChart,
  AreaSeries,
  LineSeries,
} from "lightweight-charts";
import { useTheme } from "@/app/lib/ThemeContext";
import { chartTheme } from "@/app/lib/chartTheme";

const LineGraph = ({ data }) => {
  const { theme } = useTheme();
  const palette = chartTheme(theme);
  const containerRef = useRef(null);

  const colorFor = (label, index) => {
    if (label?.includes("Actual")) return palette.success;
    if (label?.includes("LSTM")) return palette.accent;
    if (label?.includes("RF")) return palette.warning;
    return [palette.accent, palette.success, palette.warning][index] || palette.accent;
  };

  const datasets = useMemo(
    () =>
      (data?.datasets || []).map((dataset, index) => ({
        ...dataset,
        color: colorFor(dataset.label, index),
        isArea: index === 0,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, palette]
  );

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

    datasets.forEach((dataset) => {
      const series = chart.addSeries(
        dataset.isArea ? AreaSeries : LineSeries,
        dataset.isArea
          ? {
              lineColor: dataset.color,
              topColor: `${dataset.color}33`,
              bottomColor: `${dataset.color}00`,
              lineWidth: 2,
              priceLineVisible: false,
              lastValueVisible: false,
            }
          : {
              color: dataset.color,
              lineWidth: 2,
              priceLineVisible: false,
              lastValueVisible: false,
            }
      );

      const points = (data.labels || [])
        .map((label, index) => {
          const value = dataset.data?.[index];
          const time = String(label).slice(0, 10);
          if (
            !/^\d{4}-\d{2}-\d{2}$/.test(time) ||
            value === null ||
            value === undefined ||
            !Number.isFinite(Number(value))
          ) {
            return null;
          }
          return { time, value: Number(value) };
        })
        .filter(Boolean);

      series.setData(points);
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
  }, [data, datasets, palette]);

  if (!data) return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-xs text-secondary">
        {datasets.map((dataset) => (
          <span key={dataset.label} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: dataset.color }}
            />
            {dataset.label}
          </span>
        ))}
      </div>
      <div
        ref={containerRef}
        className="h-[400px] w-full"
        role="img"
        aria-label="Actual versus predicted price chart"
      />
    </div>
  );
};

export default LineGraph;
