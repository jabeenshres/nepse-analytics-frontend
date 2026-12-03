import UnusualActivityClient from "./UnusualActivityClient";
import { SERVER_BASE_URL } from "../config/constraints";
import { unusual_activity_endpoint } from "../config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

const STOCK_TYPE_DEFAULT = "stock";

function intParam(value, fallback) {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function floatParam(value, fallback) {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default async function UnusualActivityPage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;

  const lookback = intParam(params?.days_lookback, 30);
  const volumeThreshold = floatParam(params?.volume_threshold, 1.5);
  const priceThreshold = floatParam(params?.price_threshold, 4.0);
  const minVolume = intParam(params?.min_volume, 10000);
  const stockType = params?.stock_type || STOCK_TYPE_DEFAULT;

  let data = { stocks: [] };
  let error = "";

  const dataPromise = (async () => {
    try {
      const query = new URLSearchParams({
        days_lookback: String(lookback),
        volume_threshold: String(volumeThreshold),
        price_threshold: String(priceThreshold),
        min_volume: String(minVolume),
        stock_type: stockType,
      });
      return await getMarketData(
        `${SERVER_BASE_URL}${unusual_activity_endpoint}?${query.toString()}`,
        headers,
        { ttl: TTL.analysis }
      );
    } catch (err) {
      console.error("Error fetching unusual activity:", err.message);
      error =
        err.response?.data?.error ||
        err.message ||
        "Could not load unusual activity.";
      return null;
    }
  })();

  const [, result] = await Promise.all([
    requireFeature("top_stocks"),
    dataPromise,
  ]);

  if (result) data = result;

  return (
    <UnusualActivityClient
      data={data}
      error={error}
      initialLookback={lookback}
      initialVolumeThreshold={volumeThreshold}
      initialPriceThreshold={priceThreshold}
      initialMinVolume={minVolume}
      initialStockType={stockType}
    />
  );
}
