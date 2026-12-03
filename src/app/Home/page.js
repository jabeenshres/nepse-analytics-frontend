import Homedesign from "./homedesign";
import { SERVER_BASE_URL } from "../config/constraints";
import { stock_latest_endpoint, top_stocks_endpoint, indices_list_endpoint, indices_data_endpoint } from "../config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

export default async function Homee() {
  const headers = await authHeaders();
  const mePromise = requireFeature("dashboard");

  let gainer = { results: [] };
  let looser = { results: [] };
  let topStocks = { stocks: [] };
  let indices = { indices: [] };
  let nepseIndex = null;

  // Auth and all data requests start together. One failing call must not block
  // the rest, so the data group uses allSettled.
  const dataPromise = Promise.allSettled([
    getMarketData(`${SERVER_BASE_URL}${stock_latest_endpoint}?gainer=1&page_size=5&stock_type=stock`, headers),
    getMarketData(`${SERVER_BASE_URL}${stock_latest_endpoint}?gainer=0&page_size=5&stock_type=stock`, headers),
    getMarketData(`${SERVER_BASE_URL}${top_stocks_endpoint}?limit=5&min_score=40&stock_type=stock`, headers),
    getMarketData(`${SERVER_BASE_URL}${indices_list_endpoint}`, headers),
    getMarketData(`${SERVER_BASE_URL}${indices_data_endpoint}?index_id=58&limit=1`, headers),
  ]);

  const [me, settled] = await Promise.all([mePromise, dataPromise]);
  const username = me?.username || "Guest";
  const [gainerRes, looserRes, topStocksRes, indicesRes, nepseRes] = settled;

  if (gainerRes.status === "fulfilled") gainer = gainerRes.value;
  else console.error("Error fetching gainers:", gainerRes.reason?.message);

  if (looserRes.status === "fulfilled") looser = looserRes.value;
  else console.error("Error fetching losers:", looserRes.reason?.message);

  if (topStocksRes.status === "fulfilled") topStocks = topStocksRes.value;
  else console.error("Error fetching top stocks:", topStocksRes.reason?.message);

  if (indicesRes.status === "fulfilled") indices = indicesRes.value;
  else console.error("Error fetching indices:", indicesRes.reason?.message);

  if (nepseRes.status === "fulfilled" && nepseRes.value?.data?.length > 0) {
    nepseIndex = nepseRes.value.data[0];
  } else if (nepseRes.status === "rejected") {
    console.error("Error fetching NEPSE index:", nepseRes.reason?.message);
  }

  return (
    <Homedesign 
      username={username} 
      gainer={gainer} 
      looser={looser} 
      topStocks={topStocks}
      indices={indices}
      nepseIndex={nepseIndex}
    />
  );
}
