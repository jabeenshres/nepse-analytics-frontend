import { NextResponse } from "next/server";

import { SERVER_BASE_URL } from "@/app/config/constraints";

const ALLOWED_PARAMS = [
  "broker",
  "preset",
  "start_date",
  "end_date",
  "metric",
  "limit",
  "exclude_self_trades",
];

/**
 * Same-origin proxy for Broker Analytics detail.
 *
 * The client uses this to refresh only the detail panel when a broker row is
 * clicked, without a full Next.js navigation.
 */
export async function GET(request) {
  const raw = request.cookies.get("token")?.value;
  if (!raw) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  let token;
  try {
    token = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  if (!token?.access) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const params = new URLSearchParams();
  for (const key of ALLOWED_PARAMS) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) params.set(key, value);
  }

  try {
    const response = await fetch(
      `${SERVER_BASE_URL}api/stock-data/broker-analytics/detail/?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${token.access}` },
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }
    );

    const body = await response.text();
    return new NextResponse(body, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Broker analytics service is unavailable." },
      { status: 502 }
    );
  }
}
