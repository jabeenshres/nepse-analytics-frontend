import TopStocksClient from "./TopStocksClient";
import { SERVER_BASE_URL } from "../config/constraints";
import { top_stocks_endpoint } from "../config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

export default async function TopStocksPage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;
  const symbol = params?.symbol || "";
  const minScore = params?.min_score || "40";
  const limit = params?.limit || "20";
  const stockType = params?.stock_type || "stock"; // Default to regular stocks
  const analysisDate = params?.date || ""; // Date for historical analysis

  let topStocks = { stocks: [] };
  let singleStock = null;

  const ttl = analysisDate ? TTL.historical : TTL.market;

  const dataPromise = (async () => {
    if (symbol) {
      // Fetch single stock analysis with date if provided
      let url = `${SERVER_BASE_URL}${top_stocks_endpoint}?symbol=${symbol}`;
      if (analysisDate) url += `&date=${analysisDate}`;
      return { single: await getMarketData(url, headers, { ttl }) };
    }

    // Only the default tab is needed for first paint. Breakout and accumulation
    // are fetched on demand by their tabs.
    let topUrl = `${SERVER_BASE_URL}${top_stocks_endpoint}?limit=${limit}&min_score=${minScore}&stock_type=${stockType}`;
    if (analysisDate) topUrl += `&date=${analysisDate}`;
    return { top: await getMarketData(topUrl, headers, { ttl }) };
  })().catch((err) => {
    console.error("Error fetching top stocks:", err.message);
    return null;
  });

  const [, data] = await Promise.all([
    requireFeature("top_stocks"),
    dataPromise,
  ]);

  if (data?.single) {
    singleStock = data.single;
  } else if (data?.top) {
    topStocks = data.top;
  }

  return (
    <TopStocksClient 
      topStocks={topStocks}
      breakoutWatchlist={null}
      accumulationAlerts={null}
      singleStock={singleStock}
      initialSymbol={symbol}
      initialStockType={stockType}
      initialDate={analysisDate}
    />
  );
}
