# Changelog — Phases 1–5

## Broker Holdings self-trade visibility

- Added **Self Qty** and **Self %** columns, with self-trade amount shown under
  quantity.
- Self-only brokers remain visible with zero bought/sold/net.
- Added a **Self-trade quantity** sort option.
- The self-trade KPI now shows the raw self-trade quantity.
- Neutral brokers render as “Neutral” instead of incorrectly showing
  “Distrib”.
- Added a **Floorsheet reconciliation** card: gross floorsheet quantity/amount,
  self-trade quantity/amount/count, and excluding-self totals. This reconciles
  Broker Holdings with the Floorsheet page.
- Bought/Sold KPI labels now state whether self-trades are included or excluded.
- CSV includes self-trade quantity, amount and percentage.

## New pages

| Route | Description |
|---|---|
| `/VolumeSpikes` | Volume spike detector |
| `/UnusualActivity` | Suspicion-score scanner |
| `/Portfolio` | Portfolios, holdings, trades and live P/L |
| `/BrokerStreaks` | Consecutive broker accumulation/distribution |
| `/BrokerConcentration` | Buyer/seller concentration screener |
| `/BrokerFlow` | Most accumulated/distributed stocks + sector flow |
| `/BrokerCompare` | 2–4 broker comparison and daily flow chart |
| `/BrokerMatrix` | Broker × stock heatmap |
| `/BrokerMarketShare` | Broker market-share trend |
| `/SelfTrades` | Possible self-trade report |
| `/Leaders` | Turnover / volume / trade-count leaders |
| `/Compare` | 2–4 stock comparison |
| `/Watchlist` | Saved stocks and rule-based alerts |

## New route handlers

- `POST /api/portfolio`
- `POST /api/portfolio/holdings`
- `POST /api/portfolio/trades`
- `POST /api/watchlist`
- `DELETE /api/watchlist/[id]`
- `GET /api/stock-brokers` (floorsheet analysis proxy)

## Major UI changes

- Stock detail:
  - Numeric-ID or symbol lookup.
  - Candlestick data sorted ascending and deduplicated.
  - Prediction tab hidden; LSTM/RF columns removed.
  - New Brokers tab with range controls, top buyers/sellers, summary and
    large-block trades.
- Broker Holdings:
  - Avg Buy, Avg Sell, LTP and Unrealized % columns.
  - Cumulative holdings line in expanded broker rows.
  - Debounced min-net-quantity input.
  - Broker names beside numbers.
- Broker Analytics:
  - Self-trade toggle and active-mode label.
  - Daily net-flow bars and cumulative line.
  - Broker names in leaderboard/detail.
  - CSV export.
- Floorsheet:
  - Buyer/seller broker filters in the URL.
  - Large Block Trades panel.
  - Broker Pairs panel.
  - Sortable quantity/rate/amount columns.
  - CSV export.
  - Broker links to Broker Analytics.
- Dashboard:
  - Market breadth strip.
  - Historical date picker.
- Top Stocks, Screener, Stock Prices:
  - URL/state fixes, sector and 52W-proximity controls, sorting/CSV where
    applicable.
- Sidebar:
  - Volume Spikes, Unusual Activity, Leaders, Compare Stocks, Portfolio,
    Watchlist.
- BrokerNav:
  - Holdings, Analytics, Streaks, Concentration, Stock flow, Compare, Matrix,
    Market share, Self-trades.

## Shared helpers

- `src/app/lib/exportCsv.js` — one CSV download helper used across pages.
- `src/components/BrokerDailyFlowChart` — histogram + cumulative line.
- `src/components/BrokerCompareChart` — multi-broker daily net-flow lines.

## Documentation / cleanup

- Removed AI/LSTM/RF claims from `/About` and the root metadata.
- Search inputs, role toggle and loading/empty states updated.
- Existing shared components (`PageHeader`, `StatStrip`, `DatePresets`,
  `BrokerNav`, `Pagination`, `SymbolCombobox`) are reused throughout.

## Known limitations

- Top Stocks is card-based, so column sorting does not apply there.
- Cross-links are present on the main tables and all new pages, but not every
  legacy broker-number cell.
- Sector data is user-maintained.
- Floorsheet history starts 2025-10-30.
- Alerts are in-app only.
