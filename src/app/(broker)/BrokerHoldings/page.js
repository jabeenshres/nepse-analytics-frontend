import BrokerHoldingsClient from "@/app/BrokerHoldings/BrokerHoldingsClient";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import { broker_holdings_endpoint } from "@/app/config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

const DEFAULT_PRESET = "latest_30";

export default async function BrokerHoldingsPage({ searchParams }) {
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

  const preset =
    presetParam || (startDate || endDate ? "custom" : DEFAULT_PRESET);

  const dataPromise = (async () => {
    if (!symbol) return { data: null, error: null };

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

      const data = await getMarketData(
        `${SERVER_BASE_URL}${broker_holdings_endpoint}?${query.toString()}`,
        headers,
        {
          ttl: preset === "today" ? TTL.market : TTL.historical,
          timeout: 12000,
        }
      );
      return { data, error: null };
    } catch (err) {
      return {
        data: null,
        error:
          err.response?.data?.error ||
          err.message ||
          "Failed to load broker holdings",
      };
    }
  })();

  const [, result] = await Promise.all([
    requireFeature("broker_holdings"),
    dataPromise,
  ]);

  const { data, error } = result;

  return (
    <BrokerHoldingsClient
      data={data}
      error={error}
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
