import BrokerHoldingsClient from "@/app/BrokerHoldings/BrokerHoldingsClient";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import { broker_holdings_endpoint } from "@/app/config/endpoint";
import axios from "axios";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { fetchSymbolIndex } from "@/app/lib/symbols";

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
  const {
    symbols,
    suggested,
    error: symbolsError,
  } = await fetchSymbolIndex(headers);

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
