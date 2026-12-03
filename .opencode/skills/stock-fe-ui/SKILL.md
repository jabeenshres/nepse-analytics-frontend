---
name: Stock FE UI
description: Build or modify Stock_FE pages and components using the project's unified UI system. Use for frontend page work, tables, filters, tabs, stat cards, loaders, theme-aware charts, or any UI consistency change in Stock_FE.
---

# Stock FE UI

Load this skill before writing or reviewing UI code in `Stock_FE/`.

Primary references (relative to the frontend repo root):

- `AGENTS.md` — enforced frontend conventions.
- `PERFORMANCE_PLAN.md` — performance patterns and measured results.
- `src/app/globals.css` — tokens and shared classes.
- `src/components/ui/` — shared page primitives.
- `references/page-recipes.md` — copy-ready page patterns.

## Workflow

1. Read the frontend `AGENTS.md`.
2. Inspect the closest existing page that already solves the same UI shape
   (dashboard, filtered table, detail page, broker split layout, admin table).
3. Reuse shared components from `src/components/ui` before adding anything new.
4. Build the page with the standard shell:
   - root `space-y-6`
   - `PageHeader`
   - `card-compact` for filters
   - optional `StatStrip`
   - `Tabs` if the page has views
   - `card overflow-hidden` + `overflow-x-auto` + `table-modern` for tables
   - `EmptyState` / `ErrorBanner` where relevant
5. Add or update `loading.js` with `PageSkeleton`.
6. Check both themes and mobile width.
7. Stop the dev server before running `npm run build`.

## Non-negotiable rules

- One page title only, via `PageHeader`; use `backHref` for detail pages.
- Do not add another `PageContainer` or page-level max-width wrapper; `AppShell`
  already provides the shared frame.
- Use `card-pad` (`p-5`), `card-compact` (`p-4`), or a bare `card` deliberately.
  Do not invent `p-3`, `p-6`, `p-8`, `p-12` content cards.
- Use `btn-primary` / `btn-secondary` / `btn-sm` / `btn-icon`, `input-field`,
  `label-caps`, `filter-chip`, `tab-group` / `tab-item`.
- Use `Tabs`, `FilterChip`, `SecurityTypeFilter`, and `DatePresets`; do not
  duplicate their markup.
- Use `StatStrip` for 3–5 compact KPIs; do not mix it with `stat-card` in the
  same row.
- Use `table-modern` only inside a horizontally scrollable wrapper.
- Use semantic colors (`text-muted`, `text-accent`, `bg-surface`, `border-line`,
  `price-up`, `price-down`) or theme CSS variables.
- Never use `bg-gray-*`, `bg-white`, `text-black`, or hardcoded page hex colors.
- Primary actions and tabs are solid accent; the gradient is brand/hero only.
- Charts must use `chartTheme(theme)` and `useTheme()`.
- Do not auto-focus `SymbolCombobox` on mount; its dropdown should open only
  after the user clicks/focuses the field.
- Do not add floating loading spinners; route loading belongs in `loading.js`.

## Performance rules

- Start independent server work together (`Promise.all`); use `Promise.allSettled`
  when a section is optional.
- Use `getMarketData` from `src/app/lib/marketData.js` for public market data.
  Never cache `/me`, users, roles, portfolios, or other per-user data.
- Lazy-load non-default tabs and heavy charts. Use same-origin route handlers for
  browser-initiated reads/mutations; never import Axios in a client component.
- Use `useSymbolIndex()` for the symbol picker instead of sending the full index
  in the page payload.
- Use `useTransition` for filter navigation and prefetch pagination targets.
- Chart with `lightweight-charts` or CSS/HTML; do not add Chart.js/ApexCharts.

## Page checklist

- [ ] `PageHeader` with title, subtitle, optional icon/actions/back link.
- [ ] Root `space-y-6`.
- [ ] Filters in `card-compact`.
- [ ] Correct card padding scale.
- [ ] Shared controls for buttons, inputs, chips, tabs.
- [ ] Tables scroll horizontally and use `table-modern`.
- [ ] `EmptyState` and `ErrorBanner` used where needed.
- [ ] `loading.js` uses `PageSkeleton`.
- [ ] Light and dark themes both look intentional.
- [ ] Numeric values use `number-mono` and `Rs.` / `%` conventions.
- [ ] Mobile layout has no overflow or overlapping sidebar button.
- [ ] `npm run build` passes after stopping the dev server.
