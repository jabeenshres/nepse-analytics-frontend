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

export async function DELETE(request, { params }) {
  const access = token(request);
  if (!access) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  const { id } = await params;
  try {
    const response = await fetch(`${SERVER_BASE_URL}${watchlist_endpoint}${id}/`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${access}` },
      cache: "no-store",
    });
    if (response.status === 204) {
      return new NextResponse(null, { status: 204 });
    }
    const text = await response.text();
    return new NextResponse(text, {
      status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
    });
  } catch {
    return NextResponse.json({ error: "Watchlist service unavailable." }, { status: 502 });
  }
}
