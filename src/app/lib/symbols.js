import axios from "axios";

import { SERVER_BASE_URL } from "@/app/config/constraints";
import {
  stock_latest_endpoint,
  stock_symbols_endpoint,
} from "@/app/config/endpoint";
import { cached, TTL } from "./serverCache";

const INDEX_ERROR =
  "Symbol suggestions are unavailable right now. Type the exact symbol and press Enter.";

/**
 * Fetch the symbol index once, with a lightweight fallback.
 *
 * Primary: /api/stock-data/symbols/ (full list + suggestions).
 * Fallback: /api/stock-data/latest/ (only symbols that traded most recently).
 *
 * Kept on the server so the browser never downloads the full index separately
 * and typing in the picker makes zero HTTP requests.
 */
export function fetchSymbolIndex(headers) {
  return cached("stock-symbols-index", TTL.symbols, async () => {
    let symbols = [];
    let suggested = [];
    let error = "";

    try {
      const res = await axios.get(`${SERVER_BASE_URL}${stock_symbols_endpoint}`, {
        headers,
        timeout: 8000,
      });
      symbols = res.data?.symbols || [];
      suggested = res.data?.suggested || [];
    } catch (err) {
      console.error(
        "Error fetching symbol index:",
        err.response?.status,
        err.message
      );
    }

    if (!symbols.length) {
      try {
        const res = await axios.get(
          `${SERVER_BASE_URL}${stock_latest_endpoint}?page_size=500&stock_type=all`,
          { headers, timeout: 12000 }
        );
        const rows = res.data?.results || [];
        const seen = new Set();
        const fallback = [];

        for (const row of rows) {
          if (!row?.symbol || seen.has(row.symbol)) continue;
          seen.add(row.symbol);
          fallback.push({
            id: row.id,
            symbol: row.symbol,
            security_name: row.security_name,
            stock_type: row.stock_type,
          });
        }

        symbols = fallback;
      } catch (err) {
        console.error(
          "Symbol index fallback failed:",
          err.response?.status,
          err.message
        );
      }
    }

    if (!symbols.length) {
      // Do not let a transient outage poison the cache for an hour.
      throw new Error("EMPTY_SYMBOL_INDEX");
    }

    if (!suggested.length) {
      suggested = symbols
        .filter((item) => item.stock_type === "stock")
        .slice(0, 6)
        .map((item) => item.symbol);
    }

    return { symbols, suggested, error };
  }).catch(() => ({
    symbols: [],
    suggested: [],
    error: INDEX_ERROR,
  }));
}
