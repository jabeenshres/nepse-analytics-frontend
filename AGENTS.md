# Stock_FE instructions

Next.js 15 frontend for the Share Nepal stock-analysis platform. This file is the
source of truth for frontend conventions. Read it before adding or changing UI.

Related files:
- `PERFORMANCE_PLAN.md` — performance work, measured results, and remaining follow-ups.
- `src/app/globals.css` — design tokens and shared component classes.
- `tailwind.config.mjs` — semantic color aliases.
- `src/components/ui/` — shared page/layout primitives.

## Stack

- Next.js 15 App Router, React 19, JavaScript/JSX (no TypeScript).
- Tailwind CSS 3.4 with CSS-variable tokens.
- `react-icons/fi` for icons.
- `lightweight-charts` for price/line charts; simple summary bars are CSS/HTML.
- Axios for server-side API calls. Client mutations use same-origin route handlers.

## Commands

```bash
cd Stock_FE
npm run dev      # Next dev with Turbopack
npm run build    # production build + lint/type checks
npm run lint     # eslint
npm start        # run the production build
```

- Do not run `npm run build` while `npm run dev` is running. Both use `.next`
  and switching between them can invalidate the dev cache.
- Do not delete `.next` unless the cache is actually corrupted.
- The first dev compile after a cold cache is expected to be slow.

## App architecture

- `src/app/<Route>/page.js` — server component. Fetch data, apply
  `requireFeature(...)` / `authHeaders()`, then pass serializable props down.
- `src/app/<Route>/<Route>Client.jsx` — client component for interaction,
  filters, tabs, charts, and local state.
- `src/app/(broker)/` — broker route group. `layout.js` only renders children;
  each broker page renders `BrokerNav` itself below its `PageHeader`.
- `src/app/lib/auth.js` — server-only auth helpers: `getToken`, `authHeaders`,
  `getMe`, `requireAuth`, `requireFeature`.
- `src/app/config/features.js` — sidebar destinations, public paths, feature keys.
  Keep `PUBLIC_PATHS` in sync with `src/middleware.js`.
- `src/app/lib/ThemeContext.jsx` — light/dark theme provider.
- `src/app/lib/chartTheme.js` — theme palette for canvas/SVG charts.

## Page shell

`AppShell` already wraps every non-auth route in `PageContainer`:

- max width `1600px`
- `px-4 sm:px-6 lg:px-8`
- mobile top offset for the sidebar button
- `py-6`

Do **not** add another `PageContainer` or a competing `max-w-*` wrapper inside a
page. Start page content with one root `<div className="space-y-6">`.

Auth routes (`/Login`, `/Signup`) are excluded from the dashboard shell and own
their centered layout.

## Design system

### Typography

| Purpose | Class |
| --- | --- |
| Page title | `page-title` (through `PageHeader`) |
| Page subtitle | `page-subtitle` |
| Section/card title | `section-title` |
| Small caps label | `label-caps` |
| Body / table text | `text-sm` |
| Secondary text | `text-xs text-muted` |
| Prices/quantities | `number-mono` |

Use only one `<h1>` per page, via `PageHeader`. Detail pages use
`<PageHeader backHref="..." backLabel="..." />` instead of custom back links.

### Spacing and surfaces

| Use | Class |
| --- | --- |
| Page vertical rhythm | `space-y-6` |
| Standard content card | `card-pad` (`card` + `p-5`) |
| Filter/toolbar card | `card-compact` (`card` + `p-4`) |
| Bare card (table shell, hero, custom layout) | `card` |
| Table shell | `card overflow-hidden` + inner `overflow-x-auto` |
| Empty state | `EmptyState` (or `p-8`/`p-12` only inside the empty state) |
| Clickable card | `card-hover` (border/shadow only, no lift) |

Do not introduce `p-3`, `p-6`, `p-8`, or `p-12` content cards. The only allowed
large paddings are empty states, auth cards, and intentional hero areas.

### Controls

| Use | Class/component |
| --- | --- |
| Primary action | `btn-primary` |
| Secondary action | `btn-secondary` |
| Small action | `btn-sm` |
| Square icon action | `btn-icon` |
| Text input / select | `input-field` |
| Field label | `label-caps` |
| In-page tabs | `Tabs` component |
| Filter chips | `FilterChip` |
| Security type | `SecurityTypeFilter` |
| Date presets | `DatePresets` |
| Gain/loss pill | `badge-gain` / `badge-loss` |
| Signal badge | `signal-strong-buy`, `signal-buy`, `signal-hold`, `signal-sell`, `signal-strong-sell`, `alert-watch` |

Do not create new button padding, pill radius, or tab styles. Extend a shared
component or the design tokens instead.

### Tables

Use this structure for every data table:

```jsx
<div className="card overflow-hidden">
  <div className="overflow-x-auto">
    <table className="table-modern">
      <thead>
        <tr>
          <th>Symbol</th>
          <th className="text-right">Close</th>
        </tr>
      </thead>
      <tbody>{/* rows */}</tbody>
    </table>
  </div>
</div>
```

- Numeric cells: `text-right number-mono`.
- Gain/loss values: `price-up` / `price-down`.
- Empty results: render `EmptyState` or a centered `colSpan` row.
- Clickable rows must also be keyboard accessible when you touch them:
  `tabIndex={0}`, `role="button"`, `onKeyDown` for Enter/Space, and a visible
  focus state.

### Stats

Choose one pattern per page:

- `StatStrip` — compact 3–5 metric summary (Home, Floorsheet, Broker pages,
  Stock details, Indices details). Pass `columns={3|4|5}`.
- `stat-card` — standalone card when a metric needs its own visual weight.

Do not mix both patterns in the same KPI row.

### Theme and colors

- Use semantic Tailwind aliases where possible:
  `text-muted`, `text-secondary`, `text-accent`, `bg-surface`, `bg-elevated`,
  `border-line`, `text-success`, `text-danger`, `text-warning`.
- CSS variables are also allowed: `text-[var(--foreground-muted)]`, etc.
- Never use `bg-gray-*`, `bg-white`, `text-black`, or hardcoded hex colors in
  page code. White is allowed only for text on an accent background and for
  toggle thumbs.
- Primary buttons/tabs are solid accent. The blue→purple gradient is reserved for
  brand/hero decoration (`text-gradient`), not primary actions.
- Every new surface must work in both light and dark themes.

### Charts

- Use `chartTheme(theme)` from `src/app/lib/chartTheme.js` and
  `lightweight-charts` (`createChart`, `CandlestickSeries`, `LineSeries`,
  `AreaSeries`).
- Read the active theme with `useTheme()` so charts re-render on toggle.
- Do not hardcode dark tooltip/axis colors in chart options.
- Do not add Chart.js/ApexCharts. Simple summary bars should be CSS/HTML, not a
  charting library.

### Performance rules

- Parallelize independent server work: auth + data, or symbol data + page data.
  Use `Promise.all` for required work and `Promise.allSettled` for optional
  dashboard sections.
- Use `getMarketData(url, headers, { ttl })` from `src/app/lib/marketData.js`
  for non-user-specific market data. Never cache `/me`, users, roles,
  portfolios, or other per-user responses.
- Lazy-load non-default tabs (TopStocks breakout/accumulation, Indices
  comparison/analysis) through same-origin route handlers.
- Use `useSymbolIndex()` for the symbol picker; do not put the full symbol index
  back into the Floorsheet/BrokerHoldings server payload.
- Do not import Axios in client components. Use a same-origin route handler for
  mutations and browser-initiated reads.
- Keep heavy chart libraries behind `next/dynamic` and only mount them when the
  relevant tab/section is visible or opened.
- Use `useTransition` for filter navigation so the current results stay visible.
- Prefetch pagination targets on hover/focus.

### Loading, empty, and error states

- Every route that fetches data should have a `loading.js` using
  `PageSkeleton`:
  ```js
  import PageSkeleton from "@/components/ui/PageSkeleton";

  export default function Loading() {
    return <PageSkeleton header filters={1} stats={4} table rows={8} columns={7} />;
  }
  ```
- Use `ErrorBanner` for fetch errors.
- Use `EmptyState` for no-results/no-data blocks.
- Do not add floating "Loading..." spinners; the loading bar already exists.

### Search / symbol pickers

- `SymbolCombobox` must not receive `autoFocus` on initial page load. That opens
  the dropdown immediately. The dropdown should open only after the user
  clicks/focuses the search field.

## Standard page recipe

```jsx
import { FiActivity } from "react-icons/fi";
import PageHeader from "@/components/ui/PageHeader";
import Tabs from "@/components/ui/Tabs";

export default function ExampleClient({ data }) {
  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiActivity}
        title="Page title"
        subtitle="One sentence explaining the page."
        actions={<button className="btn-secondary">Action</button>}
      />

      <div className="card-compact">
        {/* filters / search / date presets / security type */}
      </div>

      {/* optional StatStrip */}

      <Tabs items={tabs} active={activeTab} onChange={setActiveTab} />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-modern">{/* ... */}</table>
        </div>
      </div>
    </div>
  );
}
```

For a new page, also:

1. Add a server `page.js` that calls `requireFeature(...)` where appropriate.
2. Add a `loading.js` using `PageSkeleton`.
3. Add the route to `src/app/config/features.js` only if it should appear in the
   sidebar, and check backend feature keys.
4. Check the mobile layout and both themes.

## Data display conventions

- Prices: `Rs. 1,234.56` using `toLocaleString("en-NP", { minimumFractionDigits: 2, maximumFractionDigits: 2 })`.
- Percentages: include `+` for gains, `-` for losses, two decimals.
- Missing values: `—` or `N/A`, never blank.
- Prices/quantities/percentages: `number-mono`.
- Gains/losses: `price-up` / `price-down` or `badge-gain` / `badge-loss`.
- Do not recompute backend-provided percentages unless there is no API value.

## Shared UI files

```
src/components/ui/
  PageHeader.jsx          page title/subtitle/actions/back link/tabs
  PageContainer.jsx       shared max-width/padding shell
  SectionHeader.jsx       section title + optional action/link
  Tabs.jsx                in-page segmented tabs
  FilterChip.jsx          one filter chip
  SecurityTypeFilter.jsx  Stocks/Mutual Funds/Debentures/All
  EmptyState.jsx          no-data block
  ErrorBanner.jsx         inline fetch error
  PageSkeleton.jsx        route loading skeleton
```

Other shared components:
`StatStrip`, `DatePresets`, `Pagination`, `SymbolCombobox`, `BrokerNav`,
`RoleCheckBox`, `LoadingBar`, chart components.

## Reference pages

Use these as the current patterns:

- Dashboard: `src/app/Home/homedesign.jsx`
- Filtered table: `src/app/Sharelist/fetchtable.jsx`
- Detail page + tabs: `src/app/Sharelist/[slug]/detailsPage.jsx`
- Stats + tabs: `src/app/Indices/IndicesClient.jsx`
- Filter card + cards: `src/app/TopStocks/TopStocksClient.jsx`
- Screener chips: `src/app/Screener/ScreenerClient.jsx`
- Filter + stat strip + table: `src/app/Floorsheet/FloorsheetClient.jsx`
- Broker subnav + split layout: `src/app/(broker)/BrokerAnalytics/BrokerAnalyticsClient.jsx`
- Admin table: `src/app/Users/userTable.jsx`

## Verification checklist

Before finishing a frontend change:

- [ ] Page uses `PageHeader` and one `h1`.
- [ ] Root content uses `space-y-6`.
- [ ] Cards use `card-pad`, `card-compact`, or a bare `card` intentionally.
- [ ] Buttons/inputs/chips/tabs use shared classes/components.
- [ ] Tables are wrapped in `overflow-x-auto` and use `table-modern`.
- [ ] Loading/empty/error states use the shared components.
- [ ] No hardcoded gray/white/black page colors.
- [ ] Works in light and dark themes.
- [ ] Charts use `chartTheme`.
- [ ] Mobile layout checked.
- [ ] `npm run build` passes once the dev server is stopped.

## Git notes

- `Stock_FE` is its own git repository.
- Do not commit unrelated pre-existing changes. Check `git status` before
  staging anything.
- The workspace root also contains `stock_BE` and `scrapdata`; do not edit them
  for frontend UI work.
