import axios from "axios";

import { cached, TTL } from "./serverCache";

/**
 * Fetch non-user-specific market data through the shared TTL cache.
 *
 * `url` is the full backend URL including query parameters, so it is also the
 * cache key. Callers must only use this for public market data, never for
 * identity, user lists, roles, or other per-user responses.
 */
export function getMarketData(
  url,
  headers,
  { ttl = TTL.market, timeout = 8000 } = {}
) {
  return cached(url, ttl, async () => {
    const response = await axios.get(url, { headers, timeout });
    return response.data;
  });
}
