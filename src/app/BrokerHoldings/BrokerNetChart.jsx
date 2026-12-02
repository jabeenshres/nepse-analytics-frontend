"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";

const Chart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => <div className="skeleton h-80 w-full" />,
});

const COLOR = "var(--color-accent)";

function buildCumulative(brokers) {
  const dates = [
    ...new Set(brokers.flatMap((broker) => broker.daily_net.map((p) => p.date))),
  ].sort();

  const series = brokers.map((broker) => {
    const byDate = Object.fromEntries(
      broker.daily_net.map((point) => [point.date, point.net_qty])
    );
    let running = 0;
    return {
      name: `Broker ${broker.broker}`,
      data: dates.map((date) => {
        running += byDate[date] || 0;
        return running;
      }),
    };
  });

  return { dates, series };
}

export default function BrokerNetChart({ brokers = [], priceContext = null }) {
  const topBrokers = useMemo(
    () =>
      [...brokers]
        .sort((a, b) => Math.abs(b.net_qty) - Math.abs(a.net_qty))
        .slice(0, 8),
    [brokers]
  );

  const { dates, series } = useMemo(
    () => buildCumulative(topBrokers),
    [topBrokers]
  );

  const overlay = useMemo(() => {
    const topFive = topBrokers.slice(0, 5);
    const combinedNet = {};
    for (const broker of topFive) {
      for (const point of broker.daily_net) {
        combinedNet[point.date] = (combinedNet[point.date] || 0) + point.net_qty;
      }
    }

    const priceByDate = Object.fromEntries(
      (priceContext?.series || []).map((point) => [point.date, point.close])
    );

    // Union of both sources so prices and net activity stay aligned even when
    // StockData and the floorsheet do not cover exactly the same days.
    const allDates = [...new Set([...dates, ...Object.keys(priceByDate)])].sort();

    let running = 0;
    const netSeries = allDates.map((date) => {
      running += combinedNet[date] || 0;
      return running;
    });
    const priceSeries = allDates.map((date) => priceByDate[date] ?? null);

    return { allDates, netSeries, priceSeries };
  }, [topBrokers, dates, priceContext]);

  if (!topBrokers.length || !dates.length) return null;

  const cumulativeOptions = {
    chart: {
      type: "line",
      toolbar: { show: false },
      background: "transparent",
      fontFamily: "inherit",
    },
    colors: ["#2563eb", "#16a34a", "#dc2626", "#7c3aed", "#d97706", "#0891b2", "#be185d", "#4b5563"],
    stroke: { curve: "smooth", width: 2 },
    markers: { size: 0 },
    xaxis: {
      categories: dates,
      labels: { style: { colors: "var(--foreground-muted)" }, rotate: -45 },
    },
    yaxis: {
      labels: {
        style: { colors: "var(--foreground-muted)" },
        formatter: (value) => Number(value).toLocaleString("en-NP"),
      },
    },
    legend: { labels: { colors: "var(--foreground-secondary)" } },
    grid: { borderColor: "var(--border-color-light)" },
    tooltip: { theme: "dark", x: { show: true } },
  };

  const overlayOptions = {
    chart: {
      type: "line",
      toolbar: { show: false },
      background: "transparent",
      fontFamily: "inherit",
    },
    colors: [COLOR, "#16a34a"],
    stroke: { curve: "smooth", width: [2, 2], dashArray: [0, 6] },
    markers: { size: 0 },
    xaxis: {
      categories: overlay.allDates,
      labels: { style: { colors: "var(--foreground-muted)" }, rotate: -45 },
    },
    yaxis: [
      {
        title: { text: "Price", style: { color: "var(--foreground-muted)" } },
        labels: { style: { colors: "var(--foreground-muted)" } },
      },
      {
        opposite: true,
        title: { text: "Top 5 net qty", style: { color: "var(--foreground-muted)" } },
        labels: { style: { colors: "var(--foreground-muted)" } },
      },
    ],
    legend: { labels: { colors: "var(--foreground-secondary)" } },
    grid: { borderColor: "var(--border-color-light)" },
    tooltip: { theme: "dark", shared: true },
  };

  return (
    <div className="grid gap-6">
      <div className="card p-6">
        <h2 className="text-lg font-semibold">Cumulative broker net</h2>
        <p className="text-xs text-[var(--foreground-muted)] mb-4">
          Running net quantity for the eight brokers with the largest absolute net in this range.
        </p>
        <Chart
          type="line"
          height={320}
          options={cumulativeOptions}
          series={series}
        />
      </div>

      {priceContext?.series?.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold">Price vs top-5 net</h2>
          <p className="text-xs text-[var(--foreground-muted)] mb-4">
            Closing price and the combined cumulative net of the five most active brokers.
          </p>
          <Chart
            type="line"
            height={320}
            options={overlayOptions}
            series={[
              { name: "Close price", data: overlay.priceSeries },
              { name: "Top 5 cumulative net", data: overlay.netSeries },
            ]}
          />
        </div>
      )}
    </div>
  );
}
