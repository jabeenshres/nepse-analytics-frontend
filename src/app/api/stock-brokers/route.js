import { NextResponse } from "next/server";

import { SERVER_BASE_URL } from "@/app/config/constraints";
import { floorsheet_analysis_endpoint } from "@/app/config/endpoint";
import { authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

export async function GET(request) {
  const headers = await authHeaders();
  if (!headers.Authorization) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }
  const symbol = request.nextUrl.searchParams.get("symbol") || "";
  if (!symbol) {
    return NextResponse.json({ error: "symbol is required." }, { status: 400 });
  }
  const params = new URLSearchParams({ symbol });
  for (const key of ["preset", "start_date", "end_date", "buyer", "seller"]) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) params.set(key, value);
  }
  try {
    const data = await getMarketData(
      `${SERVER_BASE_URL}${floorsheet_analysis_endpoint}?${params.toString()}`,
      headers,
      { ttl: TTL.analysis, timeout: 12000 }
    );
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error.response?.data?.error ||
          error.message ||
          "Could not load broker activity.",
      },
      { status: error.response?.status || 502 }
    );
  }
}
