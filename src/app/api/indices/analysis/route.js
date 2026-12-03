import { NextResponse } from "next/server";

import { SERVER_BASE_URL } from "@/app/config/constraints";
import { indices_analysis_endpoint } from "@/app/config/endpoint";
import { authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

export async function GET(request) {
  const headers = await authHeaders();
  if (!headers.Authorization) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const indexId = request.nextUrl.searchParams.get("id") || "";
  if (!/^\d+$/.test(indexId)) {
    return NextResponse.json(
      { error: "A valid index id is required." },
      { status: 400 }
    );
  }

  try {
    const data = await getMarketData(
      `${SERVER_BASE_URL}${indices_analysis_endpoint}?index_id=${indexId}&days=30`,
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
          "Could not load index analysis.",
      },
      { status: error.response?.status || 502 }
    );
  }
}
