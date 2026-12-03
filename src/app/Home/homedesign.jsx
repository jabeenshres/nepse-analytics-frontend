"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FiTrendingUp,
  FiTrendingDown,
  FiArrowRight,
  FiActivity,
  FiTarget,
  FiZap,
} from "react-icons/fi";
import StatStrip from "@/components/StatStrip/StatStrip";
import SectionHeader from "@/components/ui/SectionHeader";

function Homedesign({ username, gainer, looser, topStocks, indices, nepseIndex, breadth, initialDate = "" }) {
  const router = useRouter();

  const navigateDate = (date) => {
    router.push(date ? `/?date=${encodeURIComponent(date)}` : "/");
  };

  const formatLargeNumber = (value) => {
    if (value === null || value === undefined) return "—";
    const num = Number(value);
    if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `${(num / 1e3).toFixed(2)}K`;
    return num.toLocaleString("en-NP");
  };

  const formatPrice = (price) => {
    if (!price) return "N/A";
    return parseFloat(price).toLocaleString("en-NP", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Use percentage_change from API (calculated correctly on backend)
  // Fallback calculation using previous_day_close_price if API doesn't provide it
  const calculateChange = (data) => {
    if (data?.percentage_change !== null && data?.percentage_change !== undefined) {
      return parseFloat(data.percentage_change);
    }
    if (
      data?.close_price &&
      data?.previous_day_close_price &&
      data.previous_day_close_price > 0
    ) {
      return (
        ((parseFloat(data.close_price) - parseFloat(data.previous_day_close_price)) /
          parseFloat(data.previous_day_close_price)) *
        100
      );
    }
    return null;
  };

  const getAlertBadge = (level) => {
    const badges = {
      STRONG_BUY_SIGNAL: "signal-strong-buy",
      BUY_SIGNAL: "signal-buy",
      WATCH_CLOSELY: "alert-watch",
      MONITOR: "signal-hold",
    };
    return badges[level] || "signal-hold";
  };

  const mainIndex = nepseIndex || indices?.indices?.find((i) => i.index_id === 58);
  const indexChangePct =
    mainIndex?.percentage_change || mainIndex?.daily_change_percent || 0;
  const indexChange =
    mainIndex?.absolute_change || mainIndex?.daily_change || 0;

  return (
    <div className="space-y-5">
      {/* Compact header */}
      <section className="relative overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            background:
              "radial-gradient(ellipse at top left, rgba(59, 130, 246, 0.35) 0%, transparent 70%)",
          }}
        />
        <div className="relative px-5 py-4 md:px-6 md:py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-secondary">
              {username !== "Guest"
                ? `Welcome back, ${username}`
                : "Welcome to SHARE NEPAL"}
            </p>
            <h1 className="page-title">NEPSE Dashboard</h1>
            <p className="page-subtitle mt-1">
              Market trends, technical indicators and broker flow at a glance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={initialDate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => navigateDate(e.target.value)}
              className="input-field w-40 text-sm"
              aria-label="Market date"
            />
            {initialDate && (
              <button type="button" onClick={() => navigateDate("")} className="btn-secondary btn-sm">
                Latest
              </button>
            )}
            <Link
              href="/Sharelist"
              className="btn-primary inline-flex items-center gap-2"
            >
              <FiActivity className="w-4 h-4" />
              View All Stocks
              <FiArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Market overview */}
      <StatStrip
        items={[
          {
            label: "NEPSE Index",
            value: formatPrice(mainIndex?.close || mainIndex?.latest_close),
            sub: `${indexChangePct >= 0 ? "+" : ""}${Number(
              indexChangePct
            ).toFixed(2)}%`,
            tone: indexChangePct >= 0 ? "up" : "down",
          },
          {
            label: "Daily Change",
            value: `${indexChange >= 0 ? "+" : ""}${formatPrice(indexChange)}`,
            sub: "points",
            tone: indexChange >= 0 ? "up" : "down",
          },
          {
            label: "52 Week High",
            value: formatPrice(mainIndex?.fifty_two_weeks_high),
          },
          {
            label: "52 Week Low",
            value: formatPrice(mainIndex?.fifty_two_weeks_low),
          },
        ]}
      />

      {breadth && (
        <section className="space-y-2">
          <SectionHeader title="Market Breadth" />
          <StatStrip
            columns={5}
            items={[
              { label: "Advancers", value: breadth.advancers, tone: "up" },
              { label: "Decliners", value: breadth.decliners, tone: "down" },
              { label: "Unchanged", value: breadth.unchanged },
              {
                label: "Turnover",
                value: `Rs. ${formatLargeNumber(breadth.total_turnover)}`,
                sub: `${formatLargeNumber(breadth.total_volume)} volume`,
              },
              {
                label: "Trades",
                value: formatLargeNumber(breadth.total_trades),
                sub: breadth.date,
              },
            ]}
          />
        </section>
      )}

      {/* Top picks — compact list instead of large cards */}
      {topStocks?.stocks?.length > 0 && (
        <section>
          <SectionHeader
            icon={FiZap}
            iconClassName="text-[var(--color-warning)]"
            title="Top Picks Today"
            href="/TopStocks"
          />

          <div className="card p-0 overflow-hidden divide-y divide-[var(--border-color-light)]">
            {topStocks.stocks.slice(0, 5).map((stock) => (
              <div
                key={stock.symbol}
                className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-[var(--background-tertiary)] transition-colors"
                onClick={() => router.push(`/TopStocks?symbol=${stock.symbol}`)}
              >
                <div className="w-24 shrink-0 min-w-0">
                  <p className="font-semibold text-sm">{stock.symbol}</p>
                  <p className="text-[10px] text-[var(--foreground-muted)] truncate">
                    {stock.security_name}
                  </p>
                </div>

                <span className={`${getAlertBadge(stock.alert_level)} shrink-0`}>
                  {stock.alert_level?.replace(/_/g, " ")}
                </span>

                <p className="hidden md:block flex-1 text-xs text-[var(--foreground-secondary)] truncate">
                  {stock.summary}
                </p>

                <div className="text-right shrink-0 ml-auto">
                  <p className="font-bold number-mono text-sm">
                    Rs. {formatPrice(stock.current_price)}
                  </p>
                  <p className="text-[10px] text-[var(--foreground-muted)]">
                    Score {stock.combined_score}
                  </p>
                </div>

                <FiArrowRight className="w-4 h-4 text-[var(--foreground-muted)] shrink-0" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Gainers and Losers */}
      <section className="grid md:grid-cols-2 gap-4">
        <div className="card-compact">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[var(--color-success-bg)] flex items-center justify-center">
                <FiTrendingUp className="w-4 h-4 text-[var(--color-success)]" />
              </div>
              <h2 className="section-title">Top Gainers</h2>
            </div>
            <Link
              href="/Sharelist?gainer=1"
              className="text-[var(--color-accent)] text-sm hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="space-y-1">
            {gainer?.results?.slice(0, 5).map((stock, index) => {
              const change =
                stock.percentage_change ??
                stock.data?.[0]?.percentage_change ??
                calculateChange(stock.data?.[0]);
              return (
                <div
                  key={stock.id}
                  className="flex items-center justify-between px-2 py-2 rounded-lg hover:bg-[var(--background-tertiary)] cursor-pointer transition-colors"
                  onClick={() => router.push(`/Sharelist/${stock.id}`)}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded bg-[var(--background-tertiary)] flex items-center justify-center text-[10px] font-bold shrink-0">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm">{stock.symbol}</p>
                      <p className="text-[10px] text-[var(--foreground-muted)] truncate max-w-[150px]">
                        {stock.security_name}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold number-mono text-sm">
                      {formatPrice(stock.data?.[0]?.close_price)}
                    </p>
                    {change !== null && (
                      <span className="badge-gain text-[10px]">
                        <FiTrendingUp className="w-3 h-3" />
                        +{parseFloat(change).toFixed(2)}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-compact">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[var(--color-danger-bg)] flex items-center justify-center">
                <FiTrendingDown className="w-4 h-4 text-[var(--color-danger)]" />
              </div>
              <h2 className="section-title">Top Losers</h2>
            </div>
            <Link
              href="/Sharelist?gainer=0"
              className="text-[var(--color-accent)] text-sm hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="space-y-1">
            {looser?.results?.slice(0, 5).map((stock, index) => {
              const change =
                stock.percentage_change ??
                stock.data?.[0]?.percentage_change ??
                calculateChange(stock.data?.[0]);
              return (
                <div
                  key={stock.id}
                  className="flex items-center justify-between px-2 py-2 rounded-lg hover:bg-[var(--background-tertiary)] cursor-pointer transition-colors"
                  onClick={() => router.push(`/Sharelist/${stock.id}`)}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded bg-[var(--background-tertiary)] flex items-center justify-center text-[10px] font-bold shrink-0">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm">{stock.symbol}</p>
                      <p className="text-[10px] text-[var(--foreground-muted)] truncate max-w-[150px]">
                        {stock.security_name}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold number-mono text-sm">
                      {formatPrice(stock.data?.[0]?.close_price)}
                    </p>
                    {change !== null && (
                      <span className="badge-loss text-[10px]">
                        <FiTrendingDown className="w-3 h-3" />
                        {parseFloat(change).toFixed(2)}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sector Indices */}
      {indices?.indices?.length > 0 && (
        <section>
          <SectionHeader title="Sector Performance" href="/Indices" />
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {indices.indices.slice(0, 12).map((index) => (
              <div
                key={index.index_id}
                className="card-compact cursor-pointer transition-colors hover:border-[var(--color-accent)]"
                onClick={() => router.push(`/Indices?id=${index.index_id}`)}
              >
                <p className="text-[11px] text-[var(--foreground-muted)] truncate mb-0.5">
                  {index.index_name
                    ?.replace(" Index", "")
                    .replace(" SubIndex", "")}
                </p>
                <p className="font-bold number-mono text-sm">
                  {formatPrice(index.latest_close)}
                </p>
                <p
                  className={`text-xs font-semibold ${
                    index.daily_change_percent >= 0 ? "price-up" : "price-down"
                  }`}
                >
                  {index.daily_change_percent >= 0 ? "+" : ""}
                  {index.daily_change_percent?.toFixed(2)}%
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Quick Actions */}
      <section className="grid md:grid-cols-3 gap-3">
        <Link href="/Screener" className="card-hover p-4 group">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--color-accent)]/20 flex items-center justify-center group-hover:bg-[var(--color-accent)]/30 transition-colors">
              <FiTarget className="w-5 h-5 text-[var(--color-accent)]" />
            </div>
            <div>
              <h3 className="font-bold text-sm mb-0.5">Stock Screener</h3>
              <p className="text-xs text-[var(--foreground-muted)]">
                Filter by technical criteria
              </p>
            </div>
          </div>
        </Link>
        <Link href="/TopStocks" className="card-hover p-4 group">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--color-warning)]/20 flex items-center justify-center group-hover:bg-[var(--color-warning)]/30 transition-colors">
              <FiZap className="w-5 h-5 text-[var(--color-warning)]" />
            </div>
            <div>
              <h3 className="font-bold text-sm mb-0.5">Unusual Activity</h3>
              <p className="text-xs text-[var(--foreground-muted)]">
                Detect accumulation patterns
              </p>
            </div>
          </div>
        </Link>
        <Link href="/Indices" className="card-hover p-4 group">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--color-success)]/20 flex items-center justify-center group-hover:bg-[var(--color-success)]/30 transition-colors">
              <FiActivity className="w-5 h-5 text-[var(--color-success)]" />
            </div>
            <div>
              <h3 className="font-bold text-sm mb-0.5">Market Indices</h3>
              <p className="text-xs text-[var(--foreground-muted)]">
                Track all NEPSE indices
              </p>
            </div>
          </div>
        </Link>
      </section>
    </div>
  );
}

export default Homedesign;
