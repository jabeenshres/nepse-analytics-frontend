/**
 * Chart palette shared by Chart.js and ApexCharts.
 *
 * Canvas/SVG charts cannot resolve CSS custom properties, so we mirror the
 * light/dark tokens from globals.css here and read the active theme.
 */
const LIGHT = {
  text: "#475569",
  strong: "#0f172a",
  muted: "#64748b",
  surface: "#ffffff",
  surfaceAlt: "#f1f5f9",
  border: "rgba(100, 116, 139, 0.2)",
  grid: "rgba(100, 116, 139, 0.12)",
  success: "#16a34a",
  danger: "#dc2626",
  warning: "#d97706",
  accent: "#2563eb",
  pointBorder: "#ffffff",
};

const DARK = {
  text: "#94a3b8",
  strong: "#f1f5f9",
  muted: "#64748b",
  surface: "#111827",
  surfaceAlt: "#1f2937",
  border: "rgba(148, 163, 184, 0.2)",
  grid: "rgba(148, 163, 184, 0.1)",
  success: "#10b981",
  danger: "#ef4444",
  warning: "#f59e0b",
  accent: "#3b82f6",
  pointBorder: "#0a0e1a",
};

export function chartTheme(theme) {
  return theme === "dark" ? DARK : LIGHT;
}
