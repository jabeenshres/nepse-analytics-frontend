"use client";

/**
 * Shared filter chip used by security-type, date presets and screener selectors.
 */
export default function FilterChip({
  active = false,
  children,
  onClick,
  className = "",
  disabled = false,
  ...props
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`filter-chip ${active ? "filter-chip-active" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
