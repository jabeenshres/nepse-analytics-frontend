const TONE_CLASS = {
  up: "price-up",
  down: "price-down",
  muted: "text-muted",
};

const COLUMNS = {
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
  5: "sm:grid-cols-5",
};

/**
 * Compact single-card summary strip.
 *
 * items:   [{ label, value, sub, tone }]
 * columns: 3 | 4 | 5 (desktop columns; mobile always 2)
 */
export default function StatStrip({ items = [], columns = 4 }) {
  return (
    <div className="card overflow-hidden p-0">
      <div
        className={`grid grid-cols-2 ${COLUMNS[columns] || COLUMNS[4]} divide-y divide-[var(--border-color-light)] sm:divide-x sm:divide-y-0`}
      >
        {items.map((item, index) => (
          <div key={`${item.label}-${index}`} className="px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              {item.label}
            </p>
            <p
              className={`number-mono text-lg font-bold leading-tight ${
                TONE_CLASS[item.tone] || ""
              }`}
            >
              {item.value}
            </p>
            {item.sub && (
              <p className="truncate text-xs text-muted">{item.sub}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
