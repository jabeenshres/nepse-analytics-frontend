import { NextResponse } from "next/server";

import { authHeaders } from "@/app/lib/auth";
import { fetchSymbolIndex } from "@/app/lib/symbols";

/**
 * Same-origin symbol index used by the picker.
 *
 * Kept out of the Floorsheet/BrokerHoldings RSC payload (~56 KB for 507 rows)
 * and fetched once per browser session by `useSymbolIndex`.
 */
export async function GET() {
  const headers = await authHeaders();
  if (!headers.Authorization) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const data = await fetchSymbolIndex(headers);
  return NextResponse.json(data);
}
