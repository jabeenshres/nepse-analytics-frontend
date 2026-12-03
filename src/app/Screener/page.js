import ScreenerClient from "./ScreenerClient";
import { SERVER_BASE_URL } from "../config/constraints";
import { analysis_screener_endpoint } from "../config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";

export default async function ScreenerPage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;
  const type = params?.type || "momentum";
  const minPrice = params?.min_price || "";
  const maxPrice = params?.max_price || "";
  const limit = params?.limit || "30";
  const stockType = params?.stock_type || "stock"; // Default to regular stocks
  const threshold = params?.threshold || "5";
  const sector = params?.sector || "";

  let screenerResults = { results: [] };

  const dataPromise = (async () => {
    try {
      let url = `${SERVER_BASE_URL}${analysis_screener_endpoint}?type=${type}&limit=${limit}&stock_type=${stockType}`;
      if (minPrice) url += `&min_price=${minPrice}`;
      if (maxPrice) url += `&max_price=${maxPrice}`;
      if (threshold) url += `&threshold=${threshold}`;
      if (sector) url += `&sector=${sector}`;

      return await getMarketData(url, headers);
    } catch (err) {
      console.error("Error fetching screener:", err.message);
      return null;
    }
  })();

  const [, data] = await Promise.all([
    requireFeature("screener"),
    dataPromise,
  ]);

  if (data) screenerResults = data;

  return (
    <ScreenerClient 
      screenerResults={screenerResults}
      initialType={type}
      initialMinPrice={minPrice}
      initialMaxPrice={maxPrice}
      initialStockType={stockType}
      initialThreshold={threshold}
      initialSector={sector}
    />
  );
}
