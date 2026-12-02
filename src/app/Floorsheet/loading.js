export default function FloorsheetLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div>
        <div className="h-8 bg-[var(--background-tertiary)] rounded w-48 mb-2" />
        <div className="h-4 bg-[var(--background-tertiary)] rounded w-72" />
      </div>
      <div className="card p-4">
        <div className="h-10 bg-[var(--background-tertiary)] rounded mb-3" />
        <div className="flex gap-2">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="h-8 w-24 bg-[var(--background-tertiary)] rounded-lg" />
          ))}
        </div>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card p-6 h-24" />
        ))}
      </div>
      <div className="card p-6 h-96" />
    </div>
  );
}
