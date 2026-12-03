import { NextResponse } from "next/server";

import { SERVER_BASE_URL } from "@/app/config/constraints";
import { watchlist_endpoint } from "@/app/config/endpoint";

function token(request) {
  const raw = request.cookies.get("token")?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw)?.access || null;
  } catch {
    return null;
  }
}

export async function POST(request) {
  const access = token(request);
  if (!access) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  try {
    const response = await fetch(`${SERVER_BASE_URL}${watchlist_endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${access}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const text = await response.text();
    return new NextResponse(text, {
      status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
    });
  } catch {
    return NextResponse.json({ error: "Watchlist service unavailable." }, { status: 502 });
  }
}
