import BrokerStreaksClient from "./BrokerStreaksClient";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import { broker_analytics_streaks_endpoint } from "@/app/config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

function intParam(value, fallback) {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default async function BrokerStreaksPage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;
  const preset = params?.preset || "latest_30";
  const startDate = params?.start_date || "";
  const endDate = params?.end_date || "";
  const side = params?.side === "sell" ? "sell" : "buy";
  const minStreak = intParam(params?.min_streak, 3);
  const limit = intParam(params?.limit, 50);
  const stockType = params?.stock_type || "stock";
  const sector = params?.sector || "";

  let data = { streaks: [] };
  let error = "";

  const dataPromise = (async () => {
    try {
      const query = new URLSearchParams({
        preset,
        side,
        min_streak: String(minStreak),
        limit: String(limit),
        stock_type: stockType,
      });
      if (preset === "custom") {
        if (startDate) query.set("start_date", startDate);
        if (endDate) query.set("end_date", endDate);
      }
      if (sector) query.set("sector", sector);
      return await getMarketData(
        `${SERVER_BASE_URL}${broker_analytics_streaks_endpoint}?${query.toString()}`,
        headers,
        { ttl: TTL.analysis }
      );
    } catch (err) {
      error =
        err.response?.data?.error ||
        err.message ||
        "Could not load broker streaks.";
      return null;
    }
  })();

  const [, result] = await Promise.all([
    requireFeature("broker_holdings"),
    dataPromise,
  ]);
  if (result) data = result;

  return (
    <BrokerStreaksClient
      data={data}
      error={error}
      initialPreset={preset}
      initialStartDate={startDate}
      initialEndDate={endDate}
      initialSide={side}
      initialMinStreak={minStreak}
      initialLimit={limit}
      initialStockType={stockType}
      initialSector={sector}
    />
  );
}
