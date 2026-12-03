import axios from "axios";

import WatchlistClient from "./WatchlistClient";
import { SERVER_BASE_URL } from "../config/constraints";
import { stock_latest_endpoint, watchlist_endpoint, watchlist_alerts_endpoint } from "../config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

function resultsOf(data) {
  return Array.isArray(data) ? data : data?.results || [];
}

export default async function WatchlistPage() {
  const headers = await authHeaders();
  await requireFeature("watchlist");

  let entries = [];
  let prices = {};
  let priceDate = null;
  let alerts = [];
  let error = "";

  try {
    const response = await axios.get(
      `${SERVER_BASE_URL}${watchlist_endpoint}?page_size=200`,
      { headers, timeout: 10000 }
    );
    entries = resultsOf(response.data);
  } catch (err) {
    error = err.response?.data?.error || err.message || "Could not load watchlist.";
  }

  try {
    const latest = await getMarketData(
      `${SERVER_BASE_URL}${stock_latest_endpoint}?stock_type=all&page_size=500`,
      headers,
      { ttl: TTL.market }
    );
    for (const row of resultsOf(latest)) {
      const quote = row.data?.[0];
      if (!quote) continue;
      if (!priceDate) priceDate = quote.date;
      prices[row.symbol] = {
        close: Number(quote.close_price),
        change: row.percentage_change,
        volume: quote.total_traded_quantity,
      };
    }
  } catch (err) {
    console.error("Error loading watchlist prices:", err.message);
  }

  try {
    const response = await axios.get(
      `${SERVER_BASE_URL}${watchlist_alerts_endpoint}?page_size=20`,
      { headers, timeout: 10000 }
    );
    alerts = resultsOf(response.data);
  } catch (err) {
    console.error("Error loading watchlist alerts:", err.message);
  }

  return (
    <WatchlistClient
      entries={entries}
      prices={prices}
      alerts={alerts}
      priceDate={priceDate}
      error={error}
    />
  );
}
