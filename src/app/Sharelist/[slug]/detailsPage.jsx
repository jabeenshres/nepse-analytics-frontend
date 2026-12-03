"use client";
import React, { useEffect, useState, useMemo } from "react";
import { FiActivity, FiBarChart2, FiInfo } from "react-icons/fi";
import PageHeader from "@/components/ui/PageHeader";
import Tabs from "@/components/ui/Tabs";
import StatStrip from "@/components/StatStrip/StatStrip";
import DatePresets from "@/components/DatePresets/DatePresets";
import dynamic from "next/dynamic";

// Chart.js is heavy and the chart is below the fold; keep it out of the
// route's initial JS (was ~74 kB on top of the shared bundle).
const LineGraph = dynamic(() => import("@/components/LineGraph/LIneGraph"), {
  ssr: false,
  loading: () => <div className="h-64 skeleton" />,
});

const CandlestickChart = dynamic(
  () => import("@/components/CandleStick/candlestick"),
  {
    ssr: false,
    loading: () => <div className="h-[400px] skeleton" />,
  }
);

const ShareDataDisplay = ({ sharedata, initialSignals = null }) => {
  const validatedata = useMemo(() => sharedata.data || [], [sharedata.data]);
  const [visibleCount, setVisibleCount] = useState(5);
  const [lineGraphData, setLineGraphData] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [brokerAnalysis, setBrokerAnalysis] = useState(null);
  const [brokerPreset, setBrokerPreset] = useState("latest_30");
  const [brokerStart, setBrokerStart] = useState("");
  const [brokerEnd, setBrokerEnd] = useState("");
  const [brokerShowCustom, setBrokerShowCustom] = useState(false);
  const [brokerLoading, setBrokerLoading] = useState(false);
  const [brokerError, setBrokerError] = useState("");
  const signals = initialSignals;

  const latestData = validatedata[0];
  const previousData = validatedata[1];

  const formatPrice = (price) => {
    if (!price) return "N/A";
    return parseFloat(price).toLocaleString("en-NP", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Use percentage_change from API (calculated correctly on backend)
  // Fallback calculation using previous_day_close_price if API doesn't provide it
  const calculateChange = () => {
    // First try to use percentage_change from API
    if (latestData?.percentage_change !== null && latestData?.percentage_change !== undefined) {
      return parseFloat(latestData.percentage_change);
    }
    // Fallback: use previous_day_close_price (correct formula)
    if (latestData?.close_price && latestData?.previous_day_close_price && latestData.previous_day_close_price > 0) {
      return ((parseFloat(latestData.close_price) - parseFloat(latestData.previous_day_close_price)) / parseFloat(latestData.previous_day_close_price)) * 100;
    }
    return null;
  };

  const change = calculateChange();
  const isGain = change !== null && change > 0;

  // Prepare line graph data
  useEffect(() => {
    if (validatedata?.length) {
      const labels = [];
      const actualData = [];
      const ltsmPredictedData = [];
      const rfPredictedData = [];

      for (let i = 1; i < validatedata.length && i < 30; i++) {
        const currentShare = validatedata[i];
        const previousShare = validatedata[i - 1];

        if (!currentShare || currentShare.close_price === null) continue;

        labels.unshift(currentShare.date || "Unknown Date");
        actualData.unshift(parseFloat(currentShare.close_price));
        ltsmPredictedData.unshift(previousShare?.LSTM_predicted_close_price ? parseFloat(previousShare.LSTM_predicted_close_price) : null);
        rfPredictedData.unshift(previousShare?.RF_predicted_close_price ? parseFloat(previousShare.RF_predicted_close_price) : null);
      }

      setLineGraphData({
        labels,
        datasets: [
          { label: "Actual Price", data: actualData, borderColor: "#10b981", fill: false },
          { label: "LSTM Prediction", data: ltsmPredictedData, borderColor: "#3b82f6", fill: false },
          { label: "RF Prediction", data: rfPredictedData, borderColor: "#f59e0b", fill: false },
        ],
      });
    }
  }, [validatedata]);

  useEffect(() => {
    if (activeTab !== "brokers" || !sharedata?.symbol) return;
    let active = true;
    const controller = new AbortController();
    setBrokerLoading(true);
    setBrokerError("");
    const params = new URLSearchParams({
      symbol: sharedata.symbol,
      preset: brokerPreset,
    });
    if (brokerPreset === "custom") {
      if (brokerStart) params.set("start_date", brokerStart);
      if (brokerEnd) params.set("end_date", brokerEnd);
    }
    fetch(`/api/stock-brokers?${params.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.error || "Could not load broker activity.");
        }
        if (active) setBrokerAnalysis(data);
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setBrokerError(error.message);
        }
      })
      .finally(() => {
        if (active) setBrokerLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [activeTab, sharedata?.symbol, brokerPreset, brokerStart, brokerEnd]);

  const StockCandle = useMemo(() => {
    // The API returns newest-first. lightweight-charts needs ascending time,
    // and a duplicate date makes setData throw, so keep one candle per date.
    const byDate = new Map();

    for (const item of validatedata.slice(0, 60)) {
      if (!item?.date) continue;
      const time = String(item.date).slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(time) || byDate.has(time)) continue;

      const [open, high, low, close] = [
        item.open_price,
        item.high_price,
        item.low_price,
        item.close_price,
      ].map((value) => parseFloat(value));

      if ([open, high, low, close].some((value) => !Number.isFinite(value))) {
        continue;
      }

      byDate.set(time, { x: time, y: [open, high, low, close] });
    }

    return [...byDate.values()].sort((a, b) => a.x.localeCompare(b.x));
  }, [validatedata]);

  const getSignalBadge = (recommendation) => {
    const badges = {
      STRONG_BUY: "signal-strong-buy",
      BUY: "signal-buy",
      HOLD: "signal-hold",
      SELL: "signal-sell",
      STRONG_SELL: "signal-strong-sell",
    };
    return badges[recommendation] || "signal-hold";
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: FiBarChart2 },
    { id: "chart", label: "Price Chart", icon: FiActivity },
    { id: "brokers", label: "Brokers", icon: FiInfo },
    { id: "technical", label: "Technical Analysis", icon: FiInfo },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/Sharelist"
        backLabel="Back to Stock List"
        title={sharedata.symbol}
        subtitle={sharedata.security_name}
        actions={
          signals && (
            <>
              <span className={getSignalBadge(signals.recommendation)}>
                {signals.recommendation?.replace("_", " ")}
              </span>
              <span className="text-sm text-muted">
                Signal strength: {signals.strength}
              </span>
            </>
          )
        }
      />

      <StatStrip
        columns={5}
        items={[
          {
            label: "Current Price",
            value: `Rs. ${formatPrice(latestData?.close_price)}`,
            sub: change !== null ? `${isGain ? "+" : ""}${change.toFixed(2)}%` : "N/A",
            tone: isGain ? "up" : "down",
          },
          {
            label: "Open",
            value: formatPrice(latestData?.open_price),
          },
          {
            label: "High",
            value: formatPrice(latestData?.high_price),
            tone: "up",
          },
          {
            label: "Low",
            value: formatPrice(latestData?.low_price),
            tone: "down",
          },
          {
            label: "Volume",
            value: latestData?.total_traded_quantity?.toLocaleString() || "—",
          },
        ]}
      />

      {/* 52 Week Range */}
      <div className="card-compact">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-[var(--foreground-muted)]">52 Week Range</span>
          <span className="text-sm number-mono">
            {formatPrice(sharedata.fifty_two_weeks_low)} - {formatPrice(sharedata.fifty_two_weeks_high)}
          </span>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${
                ((parseFloat(latestData?.close_price) - parseFloat(sharedata.fifty_two_weeks_low)) /
                  (parseFloat(sharedata.fifty_two_weeks_high) - parseFloat(sharedata.fifty_two_weeks_low))) *
                100
              }%`,
            }}
          />
        </div>
      </div>

      <Tabs items={tabs} active={activeTab} onChange={setActiveTab} />

      {/* Tab Content */}
      <div className="card-pad">
        {activeTab === "overview" && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold mb-4">Recent Trading Data</h3>
            <div className="overflow-x-auto">
              <table className="table-modern">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th className="text-right">Open</th>
                    <th className="text-right">High</th>
                    <th className="text-right">Low</th>
                    <th className="text-right">Close</th>
                    <th className="text-right">Volume</th>
                  </tr>
                </thead>
                <tbody>
                  {validatedata.slice(0, visibleCount).map((entry, idx) => (
                    <tr key={entry.id || idx}>
                      <td>{entry.date}</td>
                      <td className="text-right number-mono">{formatPrice(entry.open_price)}</td>
                      <td className="text-right number-mono">{formatPrice(entry.high_price)}</td>
                      <td className="text-right number-mono">{formatPrice(entry.low_price)}</td>
                      <td className="text-right number-mono font-semibold">{formatPrice(entry.close_price)}</td>
                      <td className="text-right number-mono">{entry.total_traded_quantity?.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-4">
              {visibleCount < validatedata.length && (
                <button onClick={() => setVisibleCount(visibleCount + 10)} className="btn-secondary">
                  Show More
                </button>
              )}
              {visibleCount > 5 && (
                <button onClick={() => setVisibleCount(5)} className="btn-secondary">
                  Show Less
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === "chart" && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Candlestick Chart</h3>
            <CandlestickChart data={StockCandle} />
          </div>
        )}

        {activeTab === "brokers" && (
          <div className="space-y-5">
            <DatePresets
              preset={brokerPreset}
              showCustom={brokerShowCustom}
              startDate={brokerStart}
              endDate={brokerEnd}
              rangeLabel={
                brokerAnalysis?.date_range
                  ? `${brokerAnalysis.date_range.start} → ${brokerAnalysis.date_range.end}`
                  : ""
              }
              onSelectPreset={(value) => {
                setBrokerPreset(value);
                setBrokerShowCustom(value === "custom");
              }}
              onToggleCustom={() => {
                setBrokerPreset("custom");
                setBrokerShowCustom(true);
              }}
              onStartChange={setBrokerStart}
              onEndChange={setBrokerEnd}
              onApplyCustom={() => setBrokerPreset("custom")}
            />

            {brokerError && (
              <div className="card-compact text-sm text-[var(--color-danger)]">{brokerError}</div>
            )}
            {brokerLoading && <div className="skeleton h-40 w-full" />}

            {!brokerLoading && brokerAnalysis?.overview && (
              <>
                <StatStrip
                  items={[
                    { label: "Trades", value: brokerAnalysis.overview.total_trades?.toLocaleString() },
                    { label: "Quantity", value: brokerAnalysis.overview.total_quantity?.toLocaleString() },
                    { label: "Amount", value: `Rs. ${formatPrice(brokerAnalysis.overview.total_amount)}` },
                    { label: "Unique buyers", value: brokerAnalysis.overview.unique_buyers },
                    { label: "Unique sellers", value: brokerAnalysis.overview.unique_sellers },
                  ]}
                />

                <div className="grid gap-6 lg:grid-cols-2">
                  {[
                    ["Top buyers", brokerAnalysis.top_buyers, "buyer_broker", "total_quantity"],
                    ["Top sellers", brokerAnalysis.top_sellers, "seller_broker", "total_quantity"],
                  ].map(([title, rows, brokerKey, qtyKey]) => (
                    <div key={title} className="card overflow-hidden">
                      <h4 className="section-title px-4 py-3">{title}</h4>
                      <div className="overflow-x-auto">
                        <table className="table-modern">
                          <thead>
                            <tr><th>Broker</th><th className="text-right">Quantity</th><th className="text-right">Amount</th><th className="text-right">Trades</th></tr>
                          </thead>
                          <tbody>
                            {(rows || []).slice(0, 10).map((row) => (
                              <tr key={row[brokerKey]}>
                                <td className="number-mono">Broker {row[brokerKey]}</td>
                                <td className="text-right number-mono">{Number(row[qtyKey] || 0).toLocaleString()}</td>
                                <td className="text-right number-mono">Rs. {formatPrice(row.total_amount)}</td>
                                <td className="text-right number-mono">{row.transaction_count}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="card overflow-hidden">
                  <h4 className="section-title px-4 py-3">Large block trades</h4>
                  {brokerAnalysis.large_block_trades?.trades?.length ? (
                    <div className="overflow-x-auto">
                      <table className="table-modern">
                        <thead>
                          <tr><th>Date</th><th className="text-right">Buyer</th><th className="text-right">Seller</th><th className="text-right">Qty</th><th className="text-right">Rate</th><th className="text-right">Amount</th></tr>
                        </thead>
                        <tbody>
                          {brokerAnalysis.large_block_trades.trades.map((trade) => (
                            <tr key={`${trade.transaction_date}-${trade.transaction_no}`}>
                              <td className="number-mono">{trade.transaction_date}</td>
                              <td className="text-right number-mono">{trade.buyer_broker}</td>
                              <td className="text-right number-mono">{trade.seller_broker}</td>
                              <td className="text-right number-mono">{trade.quantity?.toLocaleString()}</td>
                              <td className="text-right number-mono">{formatPrice(trade.rate)}</td>
                              <td className="text-right number-mono">{formatPrice(trade.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="px-4 pb-4 text-sm text-muted">
                      No trades exceeded the large-block threshold.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "prediction" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4">Price Prediction Comparison</h3>
              {lineGraphData && <LineGraph data={lineGraphData} />}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="card-compact">
                <h4 className="font-semibold mb-4">Tomorrow&apos;s Prediction</h4>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[var(--foreground-muted)]">LSTM Model</span>
                    <span className="text-xl font-bold number-mono text-[var(--chart-blue)]">
                      Rs. {formatPrice(latestData?.LSTM_predicted_close_price)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[var(--foreground-muted)]">Random Forest</span>
                    <span className="text-xl font-bold number-mono text-[var(--chart-orange)]">
                      Rs. {formatPrice(latestData?.RF_predicted_close_price)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="card-compact">
                <h4 className="font-semibold mb-4">Model Performance</h4>
                <div className="overflow-x-auto">
                  <table className="table-modern">
                    <thead>
                      <tr>
                        <th>Metric</th>
                        <th className="text-right">LSTM</th>
                        <th className="text-right">RF</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Mean Absolute Error</td>
                        <td className="text-right number-mono">{sharedata.LSTM_Mean_Absolute_Error || "N/A"}</td>
                        <td className="text-right number-mono">{sharedata.RF_Mean_Absolute_Error || "N/A"}</td>
                      </tr>
                      <tr>
                        <td>R-Squared</td>
                        <td className="text-right number-mono">{sharedata.LSTM_R_Square || "N/A"}</td>
                        <td className="text-right number-mono">{sharedata.RF_R_Square || "N/A"}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "technical" && (
          <div className="space-y-6">
            {signals ? (
              <>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="stat-card">
                    <div className="stat-label">Signal Strength</div>
                    <div className="stat-value">{signals.strength}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Recommendation</div>
                    <div className="stat-value">
                      <span className={getSignalBadge(signals.recommendation)}>
                        {signals.recommendation?.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Active Signals</div>
                    <div className="stat-value">{signals.signal_count}</div>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-4">Trading Signals</h4>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {signals.signals?.map((signal, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-lg border ${
                          signal.strength === "BULLISH"
                            ? "border-[var(--color-success)] bg-[var(--color-success-bg)]"
                            : signal.strength === "BEARISH"
                            ? "border-[var(--color-danger)] bg-[var(--color-danger-bg)]"
                            : "border-[var(--border-color)] bg-[var(--background-secondary)]"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-sm">{signal.indicator}</span>
                          <span
                            className={`text-xs font-bold ${
                              signal.strength === "BULLISH"
                                ? "text-[var(--color-success)]"
                                : signal.strength === "BEARISH"
                                ? "text-[var(--color-danger)]"
                                : "text-[var(--foreground-muted)]"
                            }`}
                          >
                            {signal.strength}
                          </span>
                        </div>
                        <p className="text-sm text-[var(--foreground-secondary)]">{signal.message}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {signals.key_levels && (
                  <div>
                    <h4 className="font-semibold mb-4">Key Price Levels</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="card-compact">
                        <div className="text-sm text-[var(--foreground-muted)] mb-1">Support</div>
                        <div className="text-lg font-bold number-mono price-up">
                          Rs. {formatPrice(signals.key_levels.support)}
                        </div>
                      </div>
                      <div className="card-compact">
                        <div className="text-sm text-[var(--foreground-muted)] mb-1">Resistance</div>
                        <div className="text-lg font-bold number-mono price-down">
                          Rs. {formatPrice(signals.key_levels.resistance)}
                        </div>
                      </div>
                      <div className="card-compact">
                        <div className="text-sm text-[var(--foreground-muted)] mb-1">SMA 20</div>
                        <div className="text-lg font-bold number-mono">
                          Rs. {formatPrice(signals.key_levels.sma_20)}
                        </div>
                      </div>
                      <div className="card-compact">
                        <div className="text-sm text-[var(--foreground-muted)] mb-1">SMA 50</div>
                        <div className="text-lg font-bold number-mono">
                          Rs. {formatPrice(signals.key_levels.sma_50)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-[var(--foreground-muted)] text-center py-8">
                Technical analysis data not available for this stock.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ShareDataDisplay;
