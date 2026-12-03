# Share Nepal — Stock_FE

Next.js 15 App Router frontend for the Share Nepal NEPSE analysis platform.

## Stack

- Next.js 15 (App Router, Turbopack in development)
- React 19
- Tailwind CSS 3.4 with CSS-variable theme tokens
- `react-icons/fi`
- `lightweight-charts` for price/line charts; CSS/HTML for simple summary bars
- Axios on the server only; browser mutations use same-origin route handlers

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build + lint checks
npm start        # run the production build
npm run lint
```

Do not run `npm run build` while `npm run dev` is running: both use `.next`, and
switching between them can invalidate the dev cache.

## Architecture

- `src/app/<Route>/page.js` — server component; checks feature access, fetches
  data, and passes serializable props down.
- `src/app/<Route>/<Route>Client.jsx` — client component for interaction,
  filters, tabs, charts, and local state.
- `src/app/api/` — same-origin route handlers for browser-initiated reads and
  admin mutations. The access token stays in the httpOnly cookie.
- `src/app/lib/auth.js` — server-only auth helpers.
- `src/app/lib/marketData.js` + `serverCache.js` — short-TTL cache for
  non-user-specific market data. Never use it for users, roles, or portfolios.
- `src/app/lib/useSymbolIndex.js` — client-side symbol index, fetched once per
  session and cached in memory/sessionStorage.
- `src/components/ui/` — shared page frame, headers, tabs, chips, tables, empty
  and error states, and loading skeletons.
- `src/app/lib/chartTheme.js` — light/dark chart palette.

## Performance patterns

- Start independent server work together (`Promise.all`); use
  `Promise.allSettled` when a section is optional.
- Keep heavy chart code behind `next/dynamic` and load non-default tab data only
  when the tab is opened.
- Use `getMarketData(...)` for market responses; user-specific data stays
  uncached.
- Use `useSymbolIndex()` instead of sending the full symbol list in page props.
- Use `useTransition` for filter navigation and prefetch pagination targets.

## Documentation

- `AGENTS.md` — enforced frontend conventions and page recipe.
- `PERFORMANCE_PLAN.md` — performance work, measured results, and follow-ups.
- `.opencode/skills/stock-fe-ui/` — project skill and copy-ready page recipes.
