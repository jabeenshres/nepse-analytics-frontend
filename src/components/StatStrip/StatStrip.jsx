const TONE_CLASS = {
  up: "price-up",
  down: "price-down",
  muted: "text-[var(--foreground-muted)]",
};

/**
 * Compact single-card summary strip.
 *
 * items: [{ label, value, sub, tone }]
 */
export default function StatStrip({ items = [] }) {
  return (
    <div className="card p-0 overflow-hidden">
      <div className="grid grid-cols-2 sm:grid-cols-4">
        {items.map((item, index) => (
          <div
            key={`${item.label}-${index}`}
            className="px-4 py-3 border-b sm:border-b-0 border-[var(--border-color-light)] sm:border-r last:border-r-0 [&:nth-child(2n)]:border-r-0 sm:[&:nth-child(2n)]:border-r"
          >
            <p className="text-[11px] uppercase tracking-wide text-[var(--foreground-muted)]">
              {item.label}
            </p>
            <p
              className={`text-lg font-bold number-mono leading-tight ${
                TONE_CLASS[item.tone] || ""
              }`}
            >
              {item.value}
            </p>
            {item.sub && (
              <p className="text-[11px] text-[var(--foreground-muted)] truncate">
                {item.sub}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
