import BrokerHoldingsClient from "./BrokerHoldingsClient";
import { SERVER_BASE_URL } from "../config/constraints";
import {
  broker_holdings_endpoint,
  stock_list_endpoint,
  stock_symbols_endpoint,
} from "../config/endpoint";
import axios from "axios";
import { requireFeature, authHeaders } from "@/app/lib/auth";

const DEFAULT_PRESET = "latest_30";

export default async function BrokerHoldingsPage({ searchParams }) {
  await requireFeature("broker_holdings");
  const headers = await authHeaders();
  const params = await searchParams;

  // No default symbol: the picker drives the page.
  const symbol = (params?.symbol || "").toUpperCase();
  const presetParam = params?.preset || "";
  const startDate = params?.start_date || "";
  const endDate = params?.end_date || "";
  const sortBy = params?.sort_by || "net";
  const minNetQty = params?.min_net_qty || "0";
  const excludeSelfTrades = params?.exclude_self_trades || "true";
  const limit = params?.limit || "50";

  // The full symbol index is fetched once and filtered in the browser. Typing
  // in the picker therefore makes no HTTP requests at all.
  let symbols = [];
  let suggested = [];
  let symbolsError = "";
  try {
    const res = await axios.get(`${SERVER_BASE_URL}${stock_symbols_endpoint}`, {
      headers,
      timeout: 8000,
    });
    symbols = res.data?.symbols || [];
    suggested = res.data?.suggested || [];
  } catch (err) {
    symbolsError =
      "Symbol suggestions are unavailable right now. Type the exact symbol and press Enter.";
    console.error(
      "Error fetching symbol index:",
      err.response?.status,
      err.message
    );
  }

  // Older backend deployments do not have /symbols/ yet. Fall back to the
  // stock list endpoint so the picker still works while the API is upgraded.
  if (!symbols.length) {
    try {
      const res = await axios.get(
        `${SERVER_BASE_URL}${stock_list_endpoint}?page_size=1000&stock_type=all&include_data=false`,
        { headers, timeout: 12000 }
      );
      const rows = res.data?.results || [];
      symbols = rows.map((row) => ({
        id: row.id,
        symbol: row.symbol,
        security_name: row.security_name,
        stock_type: row.stock_type,
      }));
      if (symbols.length) {
        symbolsError = "";
        if (!suggested.length) {
          suggested = symbols
            .filter((item) => item.stock_type === "stock")
            .slice(0, 6)
            .map((item) => item.symbol);
        }
      }
    } catch (fallbackError) {
      console.error(
        "Symbol index fallback failed:",
        fallbackError.response?.status,
        fallbackError.message
      );
    }
  }

  const preset =
    presetParam || (startDate || endDate ? "custom" : DEFAULT_PRESET);

  let data = null;
  let error = null;

  if (symbol) {
    try {
      const query = new URLSearchParams({
        symbol,
        preset,
        sort_by: sortBy,
        min_net_qty: minNetQty,
        exclude_self_trades: excludeSelfTrades,
        limit,
      });

      if (preset === "custom") {
        if (startDate) query.set("start_date", startDate);
        if (endDate) query.set("end_date", endDate);
      }

      const res = await axios.get(
        `${SERVER_BASE_URL}${broker_holdings_endpoint}?${query.toString()}`,
        { headers, timeout: 12000 }
      );
      data = res.data;
    } catch (err) {
      error =
        err.response?.data?.error ||
        err.message ||
        "Failed to load broker holdings";
    }
  }

  return (
    <BrokerHoldingsClient
      data={data}
      error={error}
      symbols={symbols}
      suggested={suggested}
      indexError={symbolsError}
      initialSymbol={symbol}
      initialPreset={preset}
      initialStartDate={startDate}
      initialEndDate={endDate}
      initialSortBy={sortBy}
      initialMinNetQty={minNetQty}
      initialExcludeSelfTrades={excludeSelfTrades !== "false"}
      initialLimit={limit}
    />
  );
}
