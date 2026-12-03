import BrokerMarketShareClient from "./BrokerMarketShareClient";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import { broker_analytics_market_share_endpoint } from "@/app/config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

function intParam(value, fallback) {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default async function BrokerMarketSharePage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;
  const preset = params?.preset || "latest_30";
  const startDate = params?.start_date || "";
  const endDate = params?.end_date || "";
  const granularity = params?.granularity || "day";
  const top = intParam(params?.top, 10);

  let data = { periods: [], series: [] };
  let error = "";

  const dataPromise = (async () => {
    try {
      const query = new URLSearchParams({
        preset,
        granularity,
        top: String(top),
      });
      if (preset === "custom") {
        if (startDate) query.set("start_date", startDate);
        if (endDate) query.set("end_date", endDate);
      }
      return await getMarketData(
        `${SERVER_BASE_URL}${broker_analytics_market_share_endpoint}?${query.toString()}`,
        headers,
        { ttl: TTL.analysis }
      );
    } catch (err) {
      error = err.response?.data?.error || err.message || "Could not load market share.";
      return null;
    }
  })();

  const [, result] = await Promise.all([
    requireFeature("broker_holdings"),
    dataPromise,
  ]);
  if (result) data = result;

  return (
    <BrokerMarketShareClient
      data={data}
      error={error}
      initialPreset={preset}
      initialStartDate={startDate}
      initialEndDate={endDate}
      initialGranularity={granularity}
      initialTop={top}
    />
  );
}
