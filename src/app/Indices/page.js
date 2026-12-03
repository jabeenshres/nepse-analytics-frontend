import IndicesClient from "./IndicesClient";
import { SERVER_BASE_URL } from "../config/constraints";
import { indices_list_endpoint } from "../config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";

export default async function IndicesPage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;
  const selectedId = params?.id || "";

  let indicesList = { indices: [] };

  const dataPromise = getMarketData(
    `${SERVER_BASE_URL}${indices_list_endpoint}`,
    headers
  ).catch((error) => {
    console.error("Error fetching indices:", error.message);
    return null;
  });

  const [, data] = await Promise.all([
    requireFeature("indices"),
    dataPromise,
  ]);

  if (data) indicesList = data;

  // Comparison and detailed analysis are fetched when their tab is opened.
  return (
    <IndicesClient
      indicesList={indicesList}
      selectedAnalysis={null}
      comparison={null}
      initialSelectedId={selectedId}
    />
  );
}
