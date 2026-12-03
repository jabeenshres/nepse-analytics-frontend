import BrokerCompareClient from "./BrokerCompareClient";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import {
  broker_analytics_brokers_endpoint,
  broker_analytics_compare_endpoint,
} from "@/app/config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

export default async function BrokerComparePage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;
  const preset = params?.preset || "latest_30";
  const startDate = params?.start_date || "";
  const endDate = params?.end_date || "";
  const rawBrokers = (params?.brokers || "").trim();

  let directory = [];
  let data = { brokers: [], common_stocks: [], daily: {} };
  let error = "";

  const directoryPromise = getMarketData(
    `${SERVER_BASE_URL}${broker_analytics_brokers_endpoint}`,
    headers,
    { ttl: TTL.symbols }
  ).catch(() => ({ brokers: [] }));

  const [, directoryResult] = await Promise.all([
    requireFeature("broker_holdings"),
    directoryPromise,
  ]);
  directory = directoryResult?.brokers || [];

  let brokerIds = rawBrokers
    ? rawBrokers.split(",").map((part) => parseInt(part.trim(), 10)).filter(Number.isFinite)
    : directory.slice(0, 3).map((row) => row.number);

  if (brokerIds.length >= 2) {
    const query = new URLSearchParams({
      brokers: brokerIds.join(","),
      preset,
    });
    if (preset === "custom") {
      if (startDate) query.set("start_date", startDate);
      if (endDate) query.set("end_date", endDate);
    }
    try {
      data = await getMarketData(
        `${SERVER_BASE_URL}${broker_analytics_compare_endpoint}?${query.toString()}`,
        headers,
        { ttl: TTL.analysis }
      );
    } catch (err) {
      error = err.response?.data?.error || err.message || "Could not compare brokers.";
    }
  } else {
    error = "Select at least two brokers.";
  }

  return (
    <BrokerCompareClient
      data={data}
      directory={directory}
      error={error}
      initialBrokers={brokerIds.join(",")}
      initialPreset={preset}
      initialStartDate={startDate}
      initialEndDate={endDate}
    />
  );
}
