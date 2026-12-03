import { NextResponse } from "next/server";

import { SERVER_BASE_URL } from "@/app/config/constraints";
import { accumulation_alerts_endpoint } from "@/app/config/endpoint";
import { authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

export async function GET(request) {
  const headers = await authHeaders();
  if (!headers.Authorization) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const stockType = request.nextUrl.searchParams.get("stock_type") || "stock";
  const date = request.nextUrl.searchParams.get("date") || "";
  const params = new URLSearchParams({
    alert_level: "high",
    stock_type: stockType,
  });
  if (date) params.set("date", date);

  try {
    const data = await getMarketData(
      `${SERVER_BASE_URL}${accumulation_alerts_endpoint}?${params.toString()}`,
      headers,
      { ttl: date ? TTL.historical : TTL.market }
    );
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error.response?.data?.error ||
          error.message ||
          "Could not load accumulation alerts.",
      },
      { status: error.response?.status || 502 }
    );
  }
}
