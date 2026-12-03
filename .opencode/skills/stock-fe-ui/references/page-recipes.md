# Page recipes

Copy these shapes instead of designing a page from scratch.

## Standard list page

```jsx
import { FiActivity } from "react-icons/fi";
import PageHeader from "@/components/ui/PageHeader";

export default function ExampleClient({ rows }) {
  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiActivity}
        title="Page title"
        subtitle="One sentence explaining the page."
        actions={
          <>
            <button className="btn-secondary">Reset</button>
            <button className="btn-primary">Apply</button>
          </>
        }
      />

      <div className="card-compact">
        <div className="flex flex-wrap items-center gap-3">
          {/* input-field search, DatePresets, SecurityTypeFilter */}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-modern">
            <thead>
              <tr>
                <th>Symbol</th>
                <th className="text-right">Close</th>
                <th className="text-right">Change</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.symbol}>
                  <td className="font-semibold">{row.symbol}</td>
                  <td className="number-mono text-right">{row.close}</td>
                  <td className="number-mono text-right price-up">
                    +{row.change}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
```

## KPI strip

```jsx
import StatStrip from "@/components/StatStrip/StatStrip";

<StatStrip
  columns={4}
  items={[
    { label: "Current", value: "Rs. 1,234.56", sub: "+1.23%", tone: "up" },
    { label: "Open", value: "1,220.00" },
    { label: "High", value: "1,250.00", tone: "up" },
    { label: "Low", value: "1,210.00", tone: "down" },
  ]}
/>
```

## Tabs

```jsx
import Tabs from "@/components/ui/Tabs";

const tabs = [
  { id: "overview", label: "Overview", icon: FiGlobe },
  { id: "details", label: "Details", icon: FiActivity },
];

<Tabs items={tabs} active={activeTab} onChange={setActiveTab} />
```

## Detail page header

```jsx
<PageHeader
  backHref="/Sharelist"
  backLabel="Back to Stock List"
  title={stock.symbol}
  subtitle={stock.security_name}
  actions={<span className={signalClass}>{signal}</span>}
/>
```

## Loading route

```js
import PageSkeleton from "@/components/ui/PageSkeleton";

export default function Loading() {
  return <PageSkeleton header filters={1} stats={4} table rows={8} columns={7} />;
}
```

## Filters

```jsx
import SecurityTypeFilter from "@/components/ui/SecurityTypeFilter";
import DatePresets from "@/components/DatePresets/DatePresets";

<div className="card-compact space-y-3">
  <div className="relative">
    <FiSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
    <input className="input-field pl-9" placeholder="Search…" />
  </div>

  <div className="flex flex-wrap items-center gap-3">
    <DatePresets {...dateProps} />
    <SecurityTypeFilter value={stockType} onChange={setStockType} />
  </div>
</div>
```

## Error and empty states

```jsx
import ErrorBanner from "@/components/ui/ErrorBanner";
import EmptyState from "@/components/ui/EmptyState";

{error && <ErrorBanner title="Could not load data" message={error} />}

<div className="card overflow-hidden">
  <EmptyState
    icon={FiSearch}
    title="No results found"
    description="Try adjusting your filters."
  />
</div>
```

## Charts

```jsx
import { useTheme } from "@/app/lib/ThemeContext";
import { chartTheme } from "@/app/lib/chartTheme";

const { theme } = useTheme();
const palette = chartTheme(theme);
// Use palette.text, palette.strong, palette.surfaceAlt, palette.border,
// palette.grid, palette.success, palette.danger, palette.warning, palette.accent.
```
