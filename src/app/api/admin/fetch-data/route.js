import { NextResponse } from "next/server";

import { SERVER_BASE_URL } from "@/app/config/constraints";
import { stock_fetch_endpoint } from "@/app/config/endpoint";

const BACKEND_TIMEOUT_MS = 10 * 60 * 1000;

function readAccessToken(request) {
  const raw = request.cookies.get("token")?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw)?.access || null;
  } catch {
    return null;
  }
}

/**
 * Same-origin proxy for the admin data-fetch action.
 *
 * Keeps the access token in the httpOnly cookie instead of exposing it to the
 * browser and avoids a cross-origin preflight to the public API domain.
 */
export async function POST(request) {
  const access = readAccessToken(request);
  if (!access) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const dateFrom = typeof body?.date_from === "string" ? body.date_from : "";
  const dateTo = typeof body?.date_to === "string" ? body.date_to : "";
  if (!dateFrom || !dateTo) {
    return NextResponse.json(
      { error: "Both start and end dates are required." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(`${SERVER_BASE_URL}${stock_fetch_endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${access}`,
      },
      body: JSON.stringify({ date_from: dateFrom, date_to: dateTo }),
      cache: "no-store",
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });

    const text = await response.text();
    return new NextResponse(text, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Data service is unavailable. Please try again." },
      { status: 502 }
    );
  }
}
