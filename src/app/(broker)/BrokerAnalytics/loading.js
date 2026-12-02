export default function BrokerAnalyticsLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div>
        <div className="h-8 bg-[var(--background-tertiary)] rounded w-64 mb-2" />
        <div className="h-4 bg-[var(--background-tertiary)] rounded w-80" />
      </div>
      <div className="card p-4 h-28" />
      <div className="grid lg:grid-cols-5 gap-6">
        <div className="card h-96 lg:col-span-3" />
        <div className="space-y-4 lg:col-span-2">
          <div className="card h-24" />
          <div className="card h-96" />
        </div>
      </div>
    </div>
  );
}
