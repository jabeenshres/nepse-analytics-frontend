import FloorsheetClient from "./FloorsheetClient";
import { SERVER_BASE_URL } from "../config/constraints";
import {
  floorsheet_analysis_endpoint,
  floorsheet_data_endpoint,
  broker_analytics_pairs_endpoint,
} from "../config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

const DEFAULT_PRESET = "today";
const PAGE_SIZES = [50, 100, 250, 500];

export default async function FloorsheetPage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;

  const symbol = (params?.symbol || "").toUpperCase();
  const presetParam = params?.preset || "";
  const startDate = params?.start_date || "";
  const endDate = params?.end_date || "";
  const buyer = (params?.buyer || "").trim();
  const seller = (params?.seller || "").trim();

  const requestedSize = parseInt(params?.page_size || "100", 10);
  const pageSize = PAGE_SIZES.includes(requestedSize) ? requestedSize : 100;
  const requestedPage = parseInt(params?.page || "1", 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const preset =
    presetParam || (startDate || endDate ? "custom" : DEFAULT_PRESET);

  const dataPromise = (async () => {
    if (!symbol) return { data: null, error: null };

    try {
      const query = new URLSearchParams({
        symbol,
        preset,
        page: String(page),
        page_size: String(pageSize),
      });

      if (preset === "custom") {
        if (startDate) query.set("start_date", startDate);
        if (endDate) query.set("end_date", endDate);
      }
      if (buyer) query.set("buyer", buyer);
      if (seller) query.set("seller", seller);

      const data = await getMarketData(
        `${SERVER_BASE_URL}${floorsheet_data_endpoint}?${query.toString()}`,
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
          "Failed to load floorsheet data",
      };
    }
  })();

  const analysisPromise = (async () => {
    if (!symbol) return null;

    try {
      const query = new URLSearchParams({ symbol, preset });
      if (preset === "custom") {
        if (startDate) query.set("start_date", startDate);
        if (endDate) query.set("end_date", endDate);
      }
      if (buyer) query.set("buyer", buyer);
      if (seller) query.set("seller", seller);

      return await getMarketData(
        `${SERVER_BASE_URL}${floorsheet_analysis_endpoint}?${query.toString()}`,
        headers,
        {
          ttl: preset === "today" ? TTL.market : TTL.historical,
          timeout: 12000,
        }
      );
    } catch (err) {
      console.error("Error fetching floorsheet analysis:", err.message);
      return null;
    }
  })();

  const pairsPromise = (async () => {
    if (!symbol) return null;
    try {
      const query = new URLSearchParams({
        symbol,
        preset,
        exclude_self_trades: "true",
        limit: "20",
      });
      if (preset === "custom") {
        if (startDate) query.set("start_date", startDate);
        if (endDate) query.set("end_date", endDate);
      }
      return await getMarketData(
        `${SERVER_BASE_URL}${broker_analytics_pairs_endpoint}?${query.toString()}`,
        headers,
        {
          ttl: preset === "today" ? TTL.market : TTL.historical,
          timeout: 12000,
        }
      );
    } catch (err) {
      console.error("Error fetching broker pairs:", err.message);
      return null;
    }
  })();

  const [, result, analysis, pairs] = await Promise.all([
    requireFeature("floorsheet"),
    dataPromise,
    analysisPromise,
    pairsPromise,
  ]);

  const { data, error } = result;

  return (
    <FloorsheetClient
      data={data}
      analysis={analysis}
      pairs={pairs}
      error={error}
      initialSymbol={symbol}
      initialPreset={preset}
      initialStartDate={startDate}
      initialEndDate={endDate}
      initialBuyer={buyer}
      initialSeller={seller}
      initialPage={page}
      initialPageSize={pageSize}
      pageSizes={PAGE_SIZES}
    />
  );
}
