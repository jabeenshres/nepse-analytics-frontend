"use client";

import { FiCalendar } from "react-icons/fi";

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
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            onClick={() => onSelectPreset(option.value)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
              preset === option.value && !showCustom
                ? "bg-[var(--color-accent)] text-white border-transparent"
                : "bg-[var(--background-secondary)] text-[var(--foreground-secondary)] border-[var(--border-color)] hover:border-[var(--color-accent)]"
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {option.label}
          </button>
        ))}

        <button
          type="button"
          disabled={disabled}
          onClick={onToggleCustom}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border flex items-center gap-1.5 ${
            showCustom
              ? "bg-[var(--color-accent)] text-white border-transparent"
              : "bg-[var(--background-secondary)] text-[var(--foreground-secondary)] border-[var(--border-color)] hover:border-[var(--color-accent)]"
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          <FiCalendar className="w-4 h-4" />
          Custom
        </button>

        {trailing && (
          <div className="flex items-center gap-2 ml-auto">{trailing}</div>
        )}
      </div>

      {showCustom && (
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="bh-start-date"
              className="block text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)] mb-1"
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
              className="block text-xs font-semibold uppercase tracking-wide text-[var(--foreground-secondary)] mb-1"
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
        <p className="text-xs text-[var(--foreground-muted)] number-mono">
          {rangeLabel}
        </p>
      )}
    </div>
  );
}
