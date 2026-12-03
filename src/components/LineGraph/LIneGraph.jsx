"use client";
import React from "react";
import { Line } from "react-chartjs-2";
import { useTheme } from "@/app/lib/ThemeContext";
import { chartTheme } from "@/app/lib/chartTheme";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const LineGraph = ({ data }) => {
  const { theme } = useTheme();
  const palette = chartTheme(theme);

  if (!data) return null;

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index",
      intersect: false,
    },
    plugins: {
      legend: {
        position: "top",
        labels: {
          color: palette.text,
          usePointStyle: true,
          padding: 20,
          font: {
            size: 12,
          },
        },
      },
      title: {
        display: true,
        text: "Actual vs Predicted Prices",
        color: palette.strong,
        font: {
          size: 18,
          weight: "600",
        },
        padding: {
          bottom: 20,
        },
      },
      tooltip: {
        backgroundColor: palette.surfaceAlt,
        titleColor: palette.strong,
        bodyColor: palette.text,
        borderColor: palette.border,
        borderWidth: 1,
        padding: 12,
        displayColors: true,
        callbacks: {
          label: function(context) {
            return `${context.dataset.label}: Rs. ${context.parsed.y?.toFixed(2) || "N/A"}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          color: palette.grid,
          drawBorder: false,
        },
        ticks: {
          color: palette.text,
          maxRotation: 45,
          minRotation: 0,
        },
      },
      y: {
        grid: {
          color: palette.grid,
          drawBorder: false,
        },
        ticks: {
          color: palette.text,
          callback: function(value) {
            return "Rs. " + value.toFixed(0);
          },
        },
      },
    },
    elements: {
      point: {
        radius: 3,
        hoverRadius: 6,
      },
      line: {
        tension: 0.3,
        borderWidth: 2,
      },
    },
  };

  const colorFor = (label, index) => {
    if (label?.includes("Actual")) return palette.success;
    if (label?.includes("LSTM")) return palette.accent;
    if (label?.includes("RF")) return palette.warning;
    return [palette.accent, palette.success, palette.warning][index] || palette.accent;
  };

  const chartData = {
    labels: data.labels,
    datasets: data.datasets.map((dataset, index) => {
      const color = colorFor(dataset.label, index);
      return {
        ...dataset,
        borderColor: color,
        backgroundColor: color + "20",
        pointBackgroundColor: color,
        pointBorderColor: palette.pointBorder,
        pointBorderWidth: 2,
        fill: index === 0,
      };
    }),
  };

  return (
    <div className="w-full h-[400px]">
      <Line options={options} data={chartData} />
    </div>
  );
};

export default LineGraph;
