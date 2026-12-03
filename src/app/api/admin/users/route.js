import { NextResponse } from "next/server";

import { SERVER_BASE_URL } from "@/app/config/constraints";
import { users_endpoint } from "@/app/config/endpoint";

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
 * Same-origin proxy for admin role changes.
 *
 * The old client read the httpOnly token through a server action and then sent
 * it cross-origin. Keeping the request here removes the token from the browser.
 */
export async function PUT(request) {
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

  const id = body?.id;
  const role = body?.role;
  if (id === undefined || !["user", "manager"].includes(role)) {
    return NextResponse.json(
      { error: "A user id and a valid role are required." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(`${SERVER_BASE_URL}${users_endpoint}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${access}`,
      },
      body: JSON.stringify({ id, role }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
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
      { error: "User service is unavailable. Please try again." },
      { status: 502 }
    );
  }
}
