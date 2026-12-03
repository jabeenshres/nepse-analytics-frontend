# Stock_FE Performance Plan

Goal: reduce server TTFB, repeat-navigation cost, client JS, and payload size without
changing the product's UI or freshness expectations.

## Baseline facts

- First-load JS: ~105–138 KB; shared bundle ~105 KB.
- Symbol index: 507 rows, ~56.6 KB JSON, sent on every Floorsheet/BrokerHoldings visit.
- ApexCharts production chunk: ~570 KB, loaded immediately on BrokerHoldings.
- Favicon/manual icon asset: ~225 KB.
- `Download` and `Users` client bundles use Axios (56 KB chunk).
- `Sharelist/[slug]` fetched signals and indicators from the browser on mount; indicators were unused.
- Several pages performed `requireFeature` and page-data fetches sequentially.
- Floorsheet/BrokerHoldings fetched the symbol index before page data.
- No Next/React data cache for market-data axios calls.
- `TopStocks` used `Promise.all`, so one failure lost all sections.

## P0 — quick wins (done)

- [x] Parallelize auth + page data across dashboard pages.
- [x] Remove the symbol-index request from the Floorsheet/BrokerHoldings server render
  (client fetches it once per session).
- [x] Move stock-detail signals to the server; remove the unused indicators fetch and
  browser token.
- [x] Add safe TTL cache for non-user-specific market data (`serverCache.js`,
  `marketData.js`).
- [x] Remove the heavy BrokerBarChart Apex dependency (replaced with CSS/HTML bars).
- [x] Replace the oversized favicon/icon with generated 64px/ICO assets.
- [x] Move Download and Users mutations to same-origin route handlers; remove client Axios.
- [x] Remove unused dependencies/files (`react-toastify`, `jwt-decode`, `lib/api.js`,
  `setCookies.js`, ButtonLoader).
- [x] Remove the wasted TopStocks breakout/accumulation calls from first paint (lazy tabs).

## P1 — structural improvements (done)

- [x] Lazy-load non-default TopStocks and Indices tabs through same-origin API routes.
  (This replaces full-page streaming for those independent sections.)
- [x] Reduce the symbol-index RSC payload to zero: client fetches `/api/symbols` once
  per session and caches it in memory/sessionStorage.
- [x] Consolidate charts: `lightweight-charts` for line/candlestick, CSS/HTML for
  broker bars. Removed Chart.js, ApexCharts, and their React wrappers.
- [x] Use `useTransition` for filter navigation on Sharelist/Screener/TopStocks.
- [x] Prefetch pagination targets on hover/focus.

## P2 — backend/infrastructure

- [x] Aggregate endpoints evaluated and intentionally skipped: lazy tab loading
  reduced each page to one or two data requests, so the extra endpoint churn was
  not justified. Revisit only if backend calls become the bottleneck again.
- [x] Cache heavy backend responses: latest prices (20s), indices list/data (30s),
  floorsheet data (20s). Existing caches remain for symbols, screener, broker
  analytics, and analytics results.
- [x] Review heavy endpoints: profiled the main API calls. The screener is the only
  cold outlier (~3.9s first call, ~7ms cached, 300s TTL). If that cold cost becomes
  visible, precompute screener rows at scrape time. Broker holdings (~190ms), top
  stocks (~90ms), latest (~50ms), and indices (~50ms) are fine.
- [x] Add delivery optimizations: compression enabled, long-lived image cache
  headers, generated favicon/apple-icon assets.
- [x] Add verification: measured authenticated page/API timings and bundle sizes
  locally (see below). A Lighthouse CI budget is a useful future addition, but the
  current manual checks cover this phase.

## Measured results

Local authenticated dev-server run (relative comparison; production build should be
faster than Turbopack dev):

| Page | Warm TTFB |
| --- | --- |
| Indices | ~115 ms |
| Sharelist | ~125 ms |
| TopStocks | ~141 ms |
| Screener | ~92 ms |
| Floorsheet | ~151 ms |
| BrokerHoldings | ~87 ms |
| BrokerAnalytics | ~128 ms |
| Stock detail | ~163 ms |

| Change | Before | After |
| --- | --- | --- |
| Symbol index in Floorsheet/BrokerHoldings RSC payload | ~56.6 KB | 0 KB (client `/api/symbols`, session cache) |
| Favicon/manual icon | ~225 KB | 15 KB ICO + 7 KB PNG |
| BrokerHoldings chart library | ~570 KB ApexCharts on load | CSS/HTML bars, no chart library |
| Line/candlestick chart chunk | ApexCharts + Chart.js | one ~167 KB lazy `lightweight-charts` chunk |
| Download first-load JS | ~134 KB | ~114 KB |
| Users first-load JS | ~131 KB | ~110 KB |
| Stock detail first-load JS | ~138 KB | ~116 KB |

Backend timings (warm cache where applicable):
symbols ~7 ms, latest ~7 ms, indices list ~6 ms, indices data ~5 ms,
top stocks ~28 ms, screener ~7 ms after a ~3.9 s cold computation,
floorsheet ~7 ms, broker holdings ~134 ms, broker leaderboard ~7 ms.

## Verification

- Run `npm run build` after each phase with the dev server stopped.
- Spot-check dirty data pages for correct rendering and theme behavior.
- Confirm no user-specific data enters the shared cache.
- Confirm no client bundle imports `axios` after P0.
