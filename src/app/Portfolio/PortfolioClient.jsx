"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FiBriefcase,
  FiPlus,
  FiRefreshCw,
  FiTrendingDown,
  FiTrendingUp,
} from "react-icons/fi";
import PageHeader from "@/components/ui/PageHeader";
import StatStrip from "@/components/StatStrip/StatStrip";
import ErrorBanner from "@/components/ui/ErrorBanner";
import EmptyState from "@/components/ui/EmptyState";
import SymbolCombobox from "@/components/SymbolPicker/SymbolCombobox";
import { useSymbolIndex } from "@/app/lib/useSymbolIndex";

const formatPrice = (value) => {
  if (value === null || value === undefined) return "—";
  return Number(value).toLocaleString("en-NP", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const formatNumber = (value) => {
  if (value === null || value === undefined) return "—";
  return Number(value).toLocaleString("en-NP");
};

const formatSigned = (value) => {
  if (value === null || value === undefined) return "—";
  const n = Number(value);
  return `${n > 0 ? "+" : ""}${n.toLocaleString("en-NP", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function PortfolioClient({
  portfolios,
  selectedPortfolio,
  holdings,
  trades,
  performance,
  priceDate,
  summary,
  error,
}) {
  const router = useRouter();
  const { symbols, suggested, loading: indexLoading, error: indexError } =
    useSymbolIndex();

  const [showCreate, setShowCreate] = useState(portfolios.length === 0);
  const [portfolioName, setPortfolioName] = useState("");
  const [initialCapital, setInitialCapital] = useState("");
  const [holdingSymbol, setHoldingSymbol] = useState("");
  const [holdingQty, setHoldingQty] = useState("");
  const [holdingAvg, setHoldingAvg] = useState("");
  const [tradeSymbol, setTradeSymbol] = useState("");
  const [tradeType, setTradeType] = useState("BUY");
  const [tradeQty, setTradeQty] = useState("");
  const [tradeEntry, setTradeEntry] = useState("");
  const [tradeDate, setTradeDate] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState("");

  const stockFor = (symbol) =>
    symbols.find((item) => item.symbol === symbol?.toUpperCase());

  const selectPortfolio = (id) => {
    router.push(`/Portfolio?id=${id}`);
  };

  const createPortfolio = async (event) => {
    event.preventDefault();
    setMessage({ type: "", text: "" });

    const capital = parseFloat(initialCapital);
    if (!portfolioName.trim() || !Number.isFinite(capital) || capital < 0) {
      setMessage({
        type: "error",
        text: "Enter a portfolio name and a valid non-negative initial capital.",
      });
      return;
    }

    setSaving("portfolio");
    try {
      const response = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: portfolioName.trim(),
          initial_capital: capital,
          description: "",
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.detail || data.error || "Could not create portfolio.");
      }
      setPortfolioName("");
      setInitialCapital("");
      setShowCreate(false);
      setMessage({ type: "success", text: "Portfolio created." });
      router.push(`/Portfolio?id=${data.id}`);
      router.refresh();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSaving("");
    }
  };

  const addHolding = async (event) => {
    event.preventDefault();
    setMessage({ type: "", text: "" });
    const stock = stockFor(holdingSymbol);
    const quantity = parseInt(holdingQty, 10);
    const average = parseFloat(holdingAvg);

    if (!selectedPortfolio) {
      setMessage({ type: "error", text: "Create or select a portfolio first." });
      return;
    }
    if (!stock) {
      setMessage({ type: "error", text: "Pick a valid stock symbol." });
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0 || !Number.isFinite(average) || average < 0) {
      setMessage({
        type: "error",
        text: "Enter a positive quantity and a valid average buy price.",
      });
      return;
    }

    setSaving("holding");
    try {
      const response = await fetch("/api/portfolio/holdings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          portfolio: selectedPortfolio.id,
          stock: stock.id,
          quantity,
          average_buy_price: average,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.detail ||
            data.error ||
            (data.non_field_errors?.[0] || "Could not add holding.")
        );
      }
      setHoldingSymbol("");
      setHoldingQty("");
      setHoldingAvg("");
      setMessage({ type: "success", text: "Holding added." });
      router.refresh();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSaving("");
    }
  };

  const addTrade = async (event) => {
    event.preventDefault();
    setMessage({ type: "", text: "" });
    const stock = stockFor(tradeSymbol);
    const quantity = parseInt(tradeQty, 10);
    const entryPrice = parseFloat(tradeEntry);

    if (!selectedPortfolio) {
      setMessage({ type: "error", text: "Create or select a portfolio first." });
      return;
    }
    if (!stock) {
      setMessage({ type: "error", text: "Pick a valid stock symbol." });
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0 || !Number.isFinite(entryPrice) || entryPrice < 0) {
      setMessage({
        type: "error",
        text: "Enter a positive quantity, entry price, and date.",
      });
      return;
    }
    if (!tradeDate) {
      setMessage({ type: "error", text: "Enter the trade date." });
      return;
    }

    setSaving("trade");
    try {
      const response = await fetch("/api/portfolio/trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          portfolio: selectedPortfolio.id,
          stock: stock.id,
          trade_type: tradeType,
          quantity,
          entry_price: entryPrice,
          entry_date: tradeDate,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.detail ||
            data.error ||
            (data.non_field_errors?.[0] || "Could not add trade.")
        );
      }
      setTradeSymbol("");
      setTradeQty("");
      setTradeEntry("");
      setTradeDate("");
      setMessage({ type: "success", text: "Trade added." });
      router.refresh();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSaving("");
    }
  };

  const tone = summary.totalPnl > 0 ? "up" : summary.totalPnl < 0 ? "down" : "muted";

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiBriefcase}
        title="Portfolio"
        subtitle="Track holdings, live value and recorded trades."
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowCreate((value) => !value)}
              className="btn-secondary flex items-center gap-2"
            >
              <FiPlus className="h-4 w-4" />
              New portfolio
            </button>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="btn-secondary flex items-center gap-2"
            >
              <FiRefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </>
        }
      />

      {error && <ErrorBanner title="Could not load portfolio" message={error} />}

      {message.text && (
        <div
          className={`card-compact text-sm ${
            message.type === "error"
              ? "text-[var(--color-danger)]"
              : "text-[var(--color-success)]"
          }`}
        >
          {message.text}
        </div>
      )}

      {showCreate && (
        <form onSubmit={createPortfolio} className="card-pad space-y-4">
          <h2 className="section-title">Create a portfolio</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="label-caps mb-1 block">Name</span>
              <input
                className="input-field"
                value={portfolioName}
                onChange={(e) => setPortfolioName(e.target.value)}
                placeholder="Long-term holdings"
                required
              />
            </label>
            <label className="block">
              <span className="label-caps mb-1 block">Initial capital (Rs.)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                className="input-field"
                value={initialCapital}
                onChange={(e) => setInitialCapital(e.target.value)}
                required
              />
            </label>
          </div>
          <button
            type="submit"
            className="btn-primary"
            disabled={saving === "portfolio"}
          >
            {saving === "portfolio" ? "Creating…" : "Create portfolio"}
          </button>
        </form>
      )}

      {portfolios.length > 0 && (
        <div className="card-compact flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-secondary">
            Portfolio
            <select
              className="input-field w-64"
              value={selectedPortfolio?.id || ""}
              onChange={(e) => selectPortfolio(e.target.value)}
            >
              {portfolios.map((portfolio) => (
                <option key={portfolio.id} value={portfolio.id}>
                  {portfolio.name}
                </option>
              ))}
            </select>
          </label>
          {selectedPortfolio && (
            <span className="text-xs text-muted">
              {selectedPortfolio.holdings_count ?? holdings.length} holdings ·{" "}
              {selectedPortfolio.description || "No description"}
            </span>
          )}
        </div>
      )}

      {selectedPortfolio ? (
        <>
          <StatStrip
            columns={5}
            items={[
              {
                label: "Invested",
                value: `Rs. ${formatPrice(summary.totalInvested)}`,
              },
              {
                label: "Current value",
                value: `Rs. ${formatPrice(summary.totalCurrent)}`,
                sub: priceDate ? `Prices as of ${priceDate}` : "Latest close",
              },
              {
                label: "Total P/L",
                value: formatSigned(summary.totalPnl),
                tone,
              },
              {
                label: "Return",
                value: `${summary.totalPnlPct >= 0 ? "+" : ""}${summary.totalPnlPct.toFixed(2)}%`,
                tone,
              },
              {
                label: "Holdings",
                value: formatNumber(summary.holdingsCount),
                sub: performance?.win_rate !== undefined
                  ? `${performance.win_rate.toFixed(1)}% trade win rate`
                  : "",
              },
            ]}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={addHolding} className="card-pad space-y-3">
              <h2 className="section-title">Add holding</h2>
              <SymbolCombobox
                symbols={symbols}
                suggested={suggested}
                value={holdingSymbol}
                onSelect={setHoldingSymbol}
                loading={indexLoading}
                indexError={indexError}
              />
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="label-caps mb-1 block">Quantity</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className="input-field"
                    value={holdingQty}
                    onChange={(e) => setHoldingQty(e.target.value)}
                    required
                  />
                </label>
                <label className="block">
                  <span className="label-caps mb-1 block">Average buy</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="input-field"
                    value={holdingAvg}
                    onChange={(e) => setHoldingAvg(e.target.value)}
                    required
                  />
                </label>
              </div>
              <button
                type="submit"
                className="btn-primary"
                disabled={saving === "holding"}
              >
                {saving === "holding" ? "Adding…" : "Add holding"}
              </button>
            </form>

            <form onSubmit={addTrade} className="card-pad space-y-3">
              <h2 className="section-title">Add trade</h2>
              <SymbolCombobox
                symbols={symbols}
                suggested={suggested}
                value={tradeSymbol}
                onSelect={setTradeSymbol}
                loading={indexLoading}
                indexError={indexError}
              />
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="label-caps mb-1 block">Type</span>
                  <select
                    className="input-field"
                    value={tradeType}
                    onChange={(e) => setTradeType(e.target.value)}
                  >
                    <option value="BUY">Buy</option>
                    <option value="SELL">Sell</option>
                  </select>
                </label>
                <label className="block">
                  <span className="label-caps mb-1 block">Quantity</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className="input-field"
                    value={tradeQty}
                    onChange={(e) => setTradeQty(e.target.value)}
                    required
                  />
                </label>
                <label className="block">
                  <span className="label-caps mb-1 block">Entry price</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="input-field"
                    value={tradeEntry}
                    onChange={(e) => setTradeEntry(e.target.value)}
                    required
                  />
                </label>
                <label className="block">
                  <span className="label-caps mb-1 block">Trade date</span>
                  <input
                    type="date"
                    className="input-field"
                    value={tradeDate}
                    onChange={(e) => setTradeDate(e.target.value)}
                    required
                  />
                </label>
              </div>
              <button
                type="submit"
                className="btn-primary"
                disabled={saving === "trade"}
              >
                {saving === "trade" ? "Adding…" : "Add trade"}
              </button>
            </form>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 pb-4 pt-5">
              <h2 className="section-title">Holdings</h2>
              <span className="text-xs text-muted">
                {priceDate ? `Live close: ${priceDate}` : "Live close unavailable"}
              </span>
            </div>
            {holdings.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="table-modern">
                  <thead>
                    <tr>
                      <th>Symbol</th>
                      <th>Company</th>
                      <th className="text-right">Qty</th>
                      <th className="text-right">Avg Buy</th>
                      <th className="text-right">LTP</th>
                      <th className="text-right">Invested</th>
                      <th className="text-right">Current Value</th>
                      <th className="text-right">P/L</th>
                      <th className="text-right">P/L %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holdings.map((holding) => (
                      <tr key={holding.id}>
                        <td className="font-semibold number-mono">
                          {holding.stock_symbol}
                        </td>
                        <td className="max-w-[200px] truncate text-secondary">
                          {holding.stock_name}
                        </td>
                        <td className="text-right number-mono">
                          {formatNumber(holding.quantity)}
                        </td>
                        <td className="text-right number-mono">
                          {formatPrice(holding.average_buy_price)}
                        </td>
                        <td className="text-right number-mono">
                          {formatPrice(holding.live_price)}
                        </td>
                        <td className="text-right number-mono">
                          {formatPrice(holding.invested)}
                        </td>
                        <td className="text-right number-mono">
                          {formatPrice(holding.current_value)}
                        </td>
                        <td
                          className={`text-right number-mono font-semibold ${
                            (holding.pnl || 0) >= 0 ? "price-up" : "price-down"
                          }`}
                        >
                          {formatSigned(holding.pnl)}
                        </td>
                        <td
                          className={`text-right number-mono ${
                            (holding.pnl_pct || 0) >= 0 ? "price-up" : "price-down"
                          }`}
                        >
                          {holding.pnl_pct === null
                            ? "—"
                            : `${holding.pnl_pct >= 0 ? "+" : ""}${holding.pnl_pct.toFixed(2)}%`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={FiBriefcase}
                title="No holdings yet"
                description="Add a holding above to start tracking value and P/L."
              />
            )}
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 pb-4 pt-5">
              <h2 className="section-title">Trades</h2>
            </div>
            {trades.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="table-modern">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Symbol</th>
                      <th className="text-right">Qty</th>
                      <th className="text-right">Entry</th>
                      <th className="text-right">Exit</th>
                      <th className="text-right">Return</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trades.map((trade) => {
                      const isGain = (trade.return_amount || 0) > 0;
                      return (
                        <tr key={trade.id}>
                          <td className="number-mono">{trade.entry_date}</td>
                          <td>
                            <span
                              className={
                                trade.trade_type === "BUY"
                                  ? "badge-gain"
                                  : "badge-loss"
                              }
                            >
                              {trade.trade_type === "BUY" ? (
                                <FiTrendingUp className="h-3 w-3" />
                              ) : (
                                <FiTrendingDown className="h-3 w-3" />
                              )}
                              {trade.trade_type}
                            </span>
                          </td>
                          <td className="font-semibold number-mono">
                            {trade.stock_symbol}
                          </td>
                          <td className="text-right number-mono">
                            {formatNumber(trade.quantity)}
                          </td>
                          <td className="text-right number-mono">
                            {formatPrice(trade.entry_price)}
                          </td>
                          <td className="text-right number-mono">
                            {formatPrice(trade.exit_price)}
                          </td>
                          <td
                            className={`text-right number-mono ${
                              isGain ? "price-up" : "price-down"
                            }`}
                          >
                            {trade.return_percentage === null
                              ? "—"
                              : `${trade.return_percentage >= 0 ? "+" : ""}${Number(
                                  trade.return_percentage
                                ).toFixed(2)}%`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={FiTrendingUp}
                title="No trades recorded"
                description="Add a trade above to keep a simple transaction history."
              />
            )}
          </div>
        </>
      ) : (
        !showCreate && (
          <EmptyState
            icon={FiBriefcase}
            title="No portfolio yet"
            description="Create a portfolio to start tracking holdings and trades."
            action={
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="btn-primary"
              >
                Create portfolio
              </button>
            }
          />
        )
      )}

      {selectedPortfolio && performance && (
        <p className="text-xs text-muted">
          Performance API: invested Rs. {formatPrice(performance.total_invested)},
          current Rs. {formatPrice(performance.current_value)}, return{" "}
          {Number(performance.live_total_return || 0).toFixed(2)}% ·{" "}
          {performance.completed_trades || 0} completed trades.
        </p>
      )}
    </div>
  );
}
