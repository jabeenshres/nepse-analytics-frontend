import LeadersClient from "./LeadersClient";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import { stock_latest_endpoint } from "@/app/config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

export default async function LeadersPage() {
  const headers = await authHeaders();
  let data = { results: [] };
  let error = "";

  const dataPromise = (async () => {
    try {
      return await getMarketData(
        `${SERVER_BASE_URL}${stock_latest_endpoint}?stock_type=stock&page_size=500`,
        headers,
        { ttl: TTL.market }
      );
    } catch (err) {
      error = err.response?.data?.error || err.message || "Could not load leaders.";
      return null;
    }
  })();

  const [, result] = await Promise.all([
    requireFeature("top_stocks"),
    dataPromise,
  ]);
  if (result) data = result;

  return <LeadersClient data={data} error={error} />;
}
