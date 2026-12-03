"use client";

/**
 * One segmented tab control for every in-page tab set.
 *
 * items: [{ id, label, icon?, count? }]
 */
export default function Tabs({ items = [], active, onChange, className = "" }) {
  return (
    <div
      role="tablist"
      className={`tab-group max-w-full overflow-x-auto ${className}`}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const selected = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange?.(item.id)}
            className={`tab-item ${selected ? "active" : ""}`}
          >
            {Icon && <Icon className="h-4 w-4" />}
            {item.label}
            {item.count > 0 && (
              <span
                className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                  selected
                    ? "bg-white/20 text-white"
                    : "bg-[var(--background-tertiary)] text-muted"
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
