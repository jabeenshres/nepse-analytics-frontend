/**
 * Shared route-loading skeleton.
 *
 * Every loading.js uses this so the placeholder matches the final page shape
 * (header, filters, stats, cards/table) instead of one-off layouts.
 */
export default function PageSkeleton({
  header = true,
  filters = 1,
  stats = 0,
  cards = 0,
  table = false,
  rows = 8,
  columns = 6,
}) {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>

      {header && (
        <div>
          <div className="mb-2 h-8 w-56 rounded bg-[var(--background-tertiary)]" />
          <div className="h-4 w-80 max-w-full rounded bg-[var(--background-tertiary)]" />
        </div>
      )}

      {stats > 0 && (
        <div className="card grid grid-cols-2 sm:grid-cols-4">
          {Array.from({ length: stats }).map((_, i) => (
            <div
              key={i}
              className="border-b border-[var(--border-color-light)] px-4 py-3 sm:border-b-0 sm:border-r last:border-r-0"
            >
              <div className="mb-2 h-3 w-20 rounded bg-[var(--background-tertiary)]" />
              <div className="h-5 w-24 rounded bg-[var(--background-tertiary)]" />
            </div>
          ))}
        </div>
      )}

      {filters > 0 && (
        <div className="card space-y-3 p-4">
          {Array.from({ length: filters }).map((_, i) => (
            <div key={i} className="flex flex-wrap gap-2">
              <div className="h-9 min-w-[180px] flex-1 rounded bg-[var(--background-tertiary)]" />
              <div className="h-9 w-32 rounded bg-[var(--background-tertiary)]" />
              <div className="h-9 w-24 rounded bg-[var(--background-tertiary)]" />
            </div>
          ))}
        </div>
      )}

      {cards > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: cards }).map((_, i) => (
            <div key={i} className="card p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="h-5 w-20 rounded bg-[var(--background-tertiary)]" />
                <div className="h-5 w-24 rounded bg-[var(--background-tertiary)]" />
              </div>
              <div className="mb-3 h-8 w-32 rounded bg-[var(--background-tertiary)]" />
              <div className="h-4 w-full rounded bg-[var(--background-tertiary)]" />
            </div>
          ))}
        </div>
      )}

      {table && (
        <div className="card overflow-hidden">
          <div className="border-b border-[var(--border-color)] p-4">
            <div className="h-5 w-40 rounded bg-[var(--background-tertiary)]" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--border-color)]">
                  {Array.from({ length: columns }).map((_, i) => (
                    <th key={i} className="p-4">
                      <div className="h-3 w-16 rounded bg-[var(--background-tertiary)]" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: rows }).map((_, i) => (
                  <tr key={i} className="border-b border-[var(--border-color-light)]">
                    {Array.from({ length: columns }).map((_, j) => (
                      <td key={j} className="p-4">
                        <div className="h-4 w-16 rounded bg-[var(--background-tertiary)]" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
