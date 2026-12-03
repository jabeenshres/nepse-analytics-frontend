import CompareClient from "./CompareClient";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

export default async function ComparePage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;
  const symbols = (params?.symbols || "NABIL,ADBL,SCB").toUpperCase();
  let data = { stocks: [] };
  let error = "";

  const dataPromise = (async () => {
    try {
      return await getMarketData(
        `${SERVER_BASE_URL}api/stock-data/compare/?symbols=${encodeURIComponent(symbols)}`,
        headers,
        { ttl: TTL.market }
      );
    } catch (err) {
      error = err.response?.data?.error || err.message || "Could not compare stocks.";
      return null;
    }
  })();

  const [, result] = await Promise.all([
    requireFeature("sharelist"),
    dataPromise,
  ]);
  if (result) data = result;

  return <CompareClient data={data} error={error} initialSymbols={symbols} />;
}
