import { NextResponse } from "next/server";

import { SERVER_BASE_URL } from "@/app/config/constraints";
import { indices_compare_endpoint } from "@/app/config/endpoint";
import { authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

export async function GET() {
  const headers = await authHeaders();
  if (!headers.Authorization) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  try {
    const data = await getMarketData(
      `${SERVER_BASE_URL}${indices_compare_endpoint}?index_ids=58,51,54,55,65,59&days=30`,
      headers,
      { ttl: TTL.analysis }
    );
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error.response?.data?.error ||
          error.message ||
          "Could not load index comparison.",
      },
      { status: error.response?.status || 502 }
    );
  }
}
