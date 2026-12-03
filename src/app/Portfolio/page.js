import axios from "axios";

import PortfolioClient from "./PortfolioClient";
import { SERVER_BASE_URL } from "../config/constraints";
import {
  portfolio_performance_endpoint,
  portfolios_endpoint,
  stock_latest_endpoint,
  trades_endpoint,
} from "../config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

function resultsOf(data) {
  if (Array.isArray(data)) return data;
  return data?.results || [];
}

export default async function PortfolioPage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;
  const requestedId = params?.id || "";

  await requireFeature("portfolio");

  let portfolios = [];
  let selectedPortfolio = null;
  let trades = [];
  let performance = null;
  let prices = {};
  let priceDate = null;
  let error = "";

  try {
    const response = await axios.get(
      `${SERVER_BASE_URL}${portfolios_endpoint}?page_size=100`,
      { headers, timeout: 10000 }
    );
    portfolios = resultsOf(response.data);
    selectedPortfolio =
      portfolios.find((item) => String(item.id) === String(requestedId)) ||
      portfolios[0] ||
      null;
  } catch (err) {
    console.error("Error loading portfolios:", err.message);
    error =
      err.response?.data?.error ||
      err.message ||
      "Could not load your portfolios.";
  }

  if (selectedPortfolio) {
    const [tradesResult, performanceResult, priceResult] = await Promise.allSettled([
      axios.get(`${SERVER_BASE_URL}${trades_endpoint}?page_size=200`, {
        headers,
        timeout: 10000,
      }),
      axios.get(
        `${SERVER_BASE_URL}${portfolio_performance_endpoint}?portfolio_id=${selectedPortfolio.id}`,
        { headers, timeout: 10000 }
      ),
      getMarketData(
        `${SERVER_BASE_URL}${stock_latest_endpoint}?stock_type=all&page_size=500`,
        headers,
        { ttl: TTL.market }
      ),
    ]);

    if (tradesResult.status === "fulfilled") {
      trades = resultsOf(tradesResult.value.data).filter(
        (trade) => trade.portfolio === selectedPortfolio.id
      );
    } else {
      console.error("Error loading trades:", tradesResult.reason?.message);
    }

    if (performanceResult.status === "fulfilled") {
      performance = performanceResult.value.data;
    } else {
      console.error("Error loading performance:", performanceResult.reason?.message);
    }

    if (priceResult.status === "fulfilled") {
      for (const row of resultsOf(priceResult.value)) {
        const close = row?.data?.[0]?.close_price;
        if (!priceDate && row?.data?.[0]?.date) {
          priceDate = row.data[0].date;
        }
        if (row?.symbol && close !== null && close !== undefined) {
          prices[row.symbol] = Number(close);
        }
      }
    } else {
      console.error("Error loading latest prices:", priceResult.reason?.message);
    }
  }

  const holdings = (selectedPortfolio?.holdings || []).map((holding) => {
    const livePrice =
      prices[holding.stock_symbol] ??
      (holding.current_price ? Number(holding.current_price) : null);
    const avg = Number(holding.average_buy_price) || 0;
    const qty = Number(holding.quantity) || 0;
    const invested = avg * qty;
    const current = livePrice !== undefined ? livePrice * qty : null;
    const pnl = current !== null ? current - invested : null;
    const pnlPct = invested > 0 && pnl !== null ? (pnl / invested) * 100 : null;

    return {
      ...holding,
      live_price: livePrice ?? null,
      invested,
      current_value: current,
      pnl,
      pnl_pct: pnlPct,
    };
  });

  const totalInvested = holdings.reduce((sum, row) => sum + row.invested, 0);
  const totalCurrent = holdings.reduce(
    (sum, row) => sum + (row.current_value ?? row.invested),
    0
  );
  const totalPnl = totalCurrent - totalInvested;
  const totalPnlPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;

  return (
    <PortfolioClient
      portfolios={portfolios}
      selectedPortfolio={selectedPortfolio}
      holdings={holdings}
      trades={trades}
      performance={performance}
      priceDate={priceDate}
      summary={{
        totalInvested,
        totalCurrent,
        totalPnl,
        totalPnlPct,
        holdingsCount: holdings.length,
      }}
      error={error}
    />
  );
}
