import VolumeSpikesClient from "./VolumeSpikesClient";
import { SERVER_BASE_URL } from "../config/constraints";
import { volume_spikes_endpoint } from "../config/endpoint";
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

export default async function VolumeSpikesPage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;

  const days = intParam(params?.days, 10);
  const threshold = floatParam(params?.threshold, 2.5);
  const baselineDays = intParam(params?.baseline_days, 20);
  const stockType = params?.stock_type || STOCK_TYPE_DEFAULT;

  let data = { stocks: [], summary: {} };
  let error = "";

  const dataPromise = (async () => {
    try {
      const query = new URLSearchParams({
        days: String(days),
        threshold: String(threshold),
        baseline_days: String(baselineDays),
        stock_type: stockType,
      });
      // The legacy detector also excludes mutual funds/debentures by name.
      // When the user explicitly asks for those types (or all types), opt in.
      if (stockType === "all" || stockType === "mutual_fund") {
        query.set("include_mf", "true");
      }
      if (stockType === "all" || stockType === "debenture") {
        query.set("include_debentures", "true");
      }
      return await getMarketData(
        `${SERVER_BASE_URL}${volume_spikes_endpoint}?${query.toString()}`,
        headers,
        { ttl: TTL.analysis }
      );
    } catch (err) {
      console.error("Error fetching volume spikes:", err.message);
      error =
        err.response?.data?.error ||
        err.message ||
        "Could not load volume spikes.";
      return null;
    }
  })();

  const [, result] = await Promise.all([
    requireFeature("top_stocks"),
    dataPromise,
  ]);

  if (result) data = result;

  return (
    <VolumeSpikesClient
      data={data}
      error={error}
      initialDays={days}
      initialThreshold={threshold}
      initialBaselineDays={baselineDays}
      initialStockType={stockType}
    />
  );
}
