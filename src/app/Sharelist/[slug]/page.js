import React from "react";
import ShareDataDisplay from "./detailsPage";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import {
  analysis_signals_endpoint,
  stock_detail_endpoint,
} from "@/app/config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

export default async function Page({ params }) {
  const headers = await authHeaders();
  const { slug } = await params;

  const detailPromise = getMarketData(
    `${SERVER_BASE_URL}${stock_detail_endpoint}${slug}/`,
    headers,
    { ttl: TTL.detail }
  ).catch((error) => {
    console.error("Error fetching stock details:", error.message);
    // Return a placeholder if fetch fails
    return {
      symbol: "ERROR",
      security_name: "Could not load stock data",
      data: [],
    };
  });

  const [, sharedata] = await Promise.all([
    requireFeature("sharelist"),
    detailPromise,
  ]);

  // Signals power the header badge, so they belong in the server render. The
  // old browser call also downloaded an unused indicators payload and exposed
  // the access token.
  let initialSignals = null;
  if (sharedata?.symbol && sharedata.symbol !== "ERROR") {
    try {
      initialSignals = await getMarketData(
        `${SERVER_BASE_URL}${analysis_signals_endpoint}?symbol=${encodeURIComponent(sharedata.symbol)}`,
        headers,
        { ttl: TTL.analysis }
      );
    } catch (error) {
      console.error("Error fetching stock signals:", error.message);
    }
  }

  return (
    <ShareDataDisplay
      sharedata={sharedata}
      initialSignals={initialSignals}
    />
  );
}
