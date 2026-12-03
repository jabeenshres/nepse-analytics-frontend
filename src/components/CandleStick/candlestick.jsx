"use client";
import React from "react";
import dynamic from "next/dynamic";
import { useTheme } from "@/app/lib/ThemeContext";
import { chartTheme } from "@/app/lib/chartTheme";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

const CandlestickChart = ({ data }) => {
  const { theme } = useTheme();
  const palette = chartTheme(theme);

  const options = {
    chart: {
      type: "candlestick",
      toolbar: {
        show: true,
        tools: {
          download: true,
          selection: true,
          zoom: true,
          zoomin: true,
          zoomout: true,
          pan: true,
          reset: true,
        },
        autoSelected: "zoom",
      },
      background: "transparent",
      animations: {
        enabled: true,
        speed: 500,
      },
      foreColor: palette.text,
    },
    title: {
      text: "Price Chart",
      align: "left",
      style: {
        fontSize: "16px",
        fontWeight: "600",
        color: palette.strong,
      },
    },
    xaxis: {
      type: "datetime",
      labels: {
        format: "dd MMM",
        style: {
          colors: palette.text,
          fontSize: "12px",
        },
        datetimeUTC: false,
      },
      axisBorder: {
        color: palette.border,
      },
      axisTicks: {
        color: palette.border,
      },
    },
    yaxis: {
      tooltip: {
        enabled: true,
      },
      labels: {
        style: {
          colors: palette.text,
          fontSize: "12px",
        },
        formatter: (value) => {
          return "Rs. " + value?.toFixed(2);
        },
      },
    },
    grid: {
      borderColor: palette.grid,
      strokeDashArray: 3,
    },
    plotOptions: {
      candlestick: {
        colors: {
          upward: palette.success,
          downward: palette.danger,
        },
        wick: {
          useFillColor: true,
        },
      },
    },
    tooltip: {
      theme: theme === "dark" ? "dark" : "light",
      custom: function ({ seriesIndex, dataPointIndex, w }) {
        const o = w.globals.seriesCandleO[seriesIndex][dataPointIndex];
        const h = w.globals.seriesCandleH[seriesIndex][dataPointIndex];
        const l = w.globals.seriesCandleL[seriesIndex][dataPointIndex];
        const c = w.globals.seriesCandleC[seriesIndex][dataPointIndex];
        const date = new Date(w.globals.seriesX[seriesIndex][dataPointIndex]);

        return `
          <div style="padding: 12px; background: ${palette.surfaceAlt}; border: 1px solid ${palette.border}; border-radius: 8px;">
            <div style="margin-bottom: 8px; color: ${palette.text}; font-size: 12px;">
              ${date.toLocaleDateString("en-US", { weekday: "short", year: "numeric", month: "short", day: "numeric" })}
            </div>
            <div style="display: grid; gap: 4px; font-size: 13px;">
              <div style="display: flex; justify-content: space-between; gap: 16px;">
                <span style="color: ${palette.text};">Open:</span>
                <span style="color: ${palette.strong}; font-family: monospace;">Rs. ${o?.toFixed(2)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; gap: 16px;">
                <span style="color: ${palette.text};">High:</span>
                <span style="color: ${palette.success}; font-family: monospace;">Rs. ${h?.toFixed(2)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; gap: 16px;">
                <span style="color: ${palette.text};">Low:</span>
                <span style="color: ${palette.danger}; font-family: monospace;">Rs. ${l?.toFixed(2)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; gap: 16px;">
                <span style="color: ${palette.text};">Close:</span>
                <span style="color: ${c >= o ? palette.success : palette.danger}; font-family: monospace; font-weight: 600;">Rs. ${c?.toFixed(2)}</span>
              </div>
            </div>
          </div>
        `;
      },
    },
  };

  const series = [
    {
      name: "Price",
      data: data,
    },
  ];

  return (
    <div className="w-full">
      <Chart options={options} series={series} type="candlestick" height={400} />
    </div>
  );
};

export default CandlestickChart;
