"use client";

import { FiLayers } from "react-icons/fi";
import FilterChip from "./FilterChip";

export const SECURITY_TYPES = [
  { value: "stock", label: "Stocks" },
  { value: "mutual_fund", label: "Mutual Funds" },
  { value: "debenture", label: "Debentures" },
  { value: "all", label: "All Types" },
];

/**
 * One security-type control shared by Sharelist, Screener and TopStocks.
 */
export default function SecurityTypeFilter({
  value,
  onChange,
  options = SECURITY_TYPES,
  label = "Security type",
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
        <FiLayers className="h-4 w-4" />
        {label}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <FilterChip
            key={option.value}
            active={value === option.value}
            onClick={() => onChange?.(option.value)}
          >
            {option.label}
          </FilterChip>
        ))}
      </div>
    </div>
  );
}
