import SelfTradesClient from "./SelfTradesClient";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import { self_trades_endpoint } from "@/app/config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

function intParam(value, fallback) {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default async function SelfTradesPage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;
  const preset = params?.preset || "latest_30";
  const startDate = params?.start_date || "";
  const endDate = params?.end_date || "";
  const limit = intParam(params?.limit, 50);
  const stockType = params?.stock_type || "stock";
  const sector = params?.sector || "";

  let data = { stocks: [] };
  let error = "";

  const dataPromise = (async () => {
    try {
      const query = new URLSearchParams({
        preset,
        limit: String(limit),
        stock_type: stockType,
      });
      if (preset === "custom") {
        if (startDate) query.set("start_date", startDate);
        if (endDate) query.set("end_date", endDate);
      }
      if (sector) query.set("sector", sector);
      return await getMarketData(
        `${SERVER_BASE_URL}${self_trades_endpoint}?${query.toString()}`,
        headers,
        { ttl: TTL.analysis }
      );
    } catch (err) {
      error = err.response?.data?.error || err.message || "Could not load self-trades.";
      return null;
    }
  })();

  const [, result] = await Promise.all([
    requireFeature("broker_holdings"),
    dataPromise,
  ]);
  if (result) data = result;

  return (
    <SelfTradesClient
      data={data}
      error={error}
      initialPreset={preset}
      initialStartDate={startDate}
      initialEndDate={endDate}
      initialLimit={limit}
      initialStockType={stockType}
      initialSector={sector}
    />
  );
}
