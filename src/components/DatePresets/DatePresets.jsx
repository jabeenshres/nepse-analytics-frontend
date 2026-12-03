"use client";

import { FiCalendar } from "react-icons/fi";
import FilterChip from "@/components/ui/FilterChip";

export const PRESET_OPTIONS = [
  { value: "latest_30", label: "Latest 30d" },
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "this_week", label: "This week" },
  { value: "last_week", label: "Last week" },
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
];

export default function DatePresets({
  preset,
  disabled = false,
  showCustom = false,
  startDate,
  endDate,
  rangeLabel,
  onSelectPreset,
  onToggleCustom,
  onStartChange,
  onEndChange,
  onApplyCustom,
  trailing = null,
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {PRESET_OPTIONS.map((option) => (
          <FilterChip
            key={option.value}
            disabled={disabled}
            active={preset === option.value && !showCustom}
            onClick={() => onSelectPreset(option.value)}
          >
            {option.label}
          </FilterChip>
        ))}

        <FilterChip disabled={disabled} active={showCustom} onClick={onToggleCustom}>
          <FiCalendar className="h-4 w-4" />
          Custom
        </FilterChip>

        {trailing && (
          <div className="flex items-center gap-2 ml-auto">{trailing}</div>
        )}
      </div>

      {showCustom && (
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="bh-start-date"
              className="mb-1 block label-caps"
            >
              Start
            </label>
            <input
              id="bh-start-date"
              type="date"
              className="input-field"
              value={startDate}
              onChange={(event) => onStartChange(event.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="bh-end-date"
              className="mb-1 block label-caps"
            >
              End
            </label>
            <input
              id="bh-end-date"
              type="date"
              className="input-field"
              value={endDate}
              onChange={(event) => onEndChange(event.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={onApplyCustom}
            disabled={!startDate || !endDate}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Apply range
          </button>
        </div>
      )}

      {rangeLabel && (
        <p className="number-mono text-xs text-muted">
          {rangeLabel}
        </p>
      )}
    </div>
  );
}
