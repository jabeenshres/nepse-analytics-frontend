import BrokerAnalyticsClient from "./BrokerAnalyticsClient";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import {
  broker_analytics_detail_endpoint,
  broker_analytics_leaderboard_endpoint,
} from "@/app/config/endpoint";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";

const DEFAULT_PRESET = "today";
const DEFAULT_SORT = "turnover";
const DEFAULT_METRIC = "quantity";

export default async function BrokerAnalyticsPage({ searchParams }) {
  const headers = await authHeaders();
  const params = await searchParams;

  const presetParam = params?.preset || "";
  const startDate = params?.start_date || "";
  const endDate = params?.end_date || "";
  const sortBy = params?.sort || DEFAULT_SORT;
  const metric = params?.metric || DEFAULT_METRIC;
  const excludeSelfTrades = params?.exclude_self_trades || "true";

  const preset =
    presetParam || (startDate || endDate ? "custom" : DEFAULT_PRESET);

  const requestedBroker = parseInt(params?.broker || "", 10);
  const requestedLimit = parseInt(params?.limit || "10", 10);
  const detailLimit = Number.isFinite(requestedLimit)
    ? Math.max(1, Math.min(requestedLimit, 50))
    : 10;

  const buildQuery = (extra = {}) => {
    const query = new URLSearchParams();
    query.set("preset", preset);
    query.set(
      "exclude_self_trades",
      excludeSelfTrades !== "false" ? "true" : "false"
    );
    if (preset === "custom") {
      if (startDate) query.set("start_date", startDate);
      if (endDate) query.set("end_date", endDate);
    }
    for (const [key, value] of Object.entries(extra)) {
      if (value !== undefined && value !== null && value !== "") {
        query.set(key, String(value));
      }
    }
    return query.toString();
  };

  const loadLeaderboard = () =>
    getMarketData(
      `${SERVER_BASE_URL}${broker_analytics_leaderboard_endpoint}?${buildQuery({
        sort: sortBy,
        limit: 100,
      })}`,
      headers,
      { timeout: 15000 }
    );

  const loadDetail = (broker) =>
    getMarketData(
      `${SERVER_BASE_URL}${broker_analytics_detail_endpoint}?${buildQuery({
        broker,
        metric,
        limit: detailLimit,
      })}`,
      headers,
      { timeout: 15000 }
    );

  const hasRequestedBroker = Number.isFinite(requestedBroker) && requestedBroker > 0;

  // Leaderboard and a requested broker detail are independent.
  const [leaderboardResult, requestedDetailResult] = await Promise.all([
    loadLeaderboard()
      .then((data) => ({ data, error: null }))
      .catch((err) => ({
        data: null,
        error:
          err.response?.data?.error ||
          err.message ||
          "Failed to load broker leaderboard",
      })),
    hasRequestedBroker
      ? loadDetail(requestedBroker)
          .then((data) => ({ data, error: null }))
          .catch((err) => ({
            data: null,
            error:
              err.response?.data?.error ||
              err.message ||
              "Failed to load broker detail",
          }))
      : Promise.resolve(null),
  ]);

  await requireFeature("broker_holdings");

  let leaderboard = leaderboardResult.data;
  let error = leaderboardResult.error;

  // Auto-select the top broker so the page has content on first load.
  const broker = hasRequestedBroker
    ? requestedBroker
    : leaderboard?.brokers?.[0]?.broker || null;

  let detail = requestedDetailResult?.data || null;
  let detailError = requestedDetailResult?.error || null;

  if (broker && !requestedDetailResult) {
    try {
      detail = await loadDetail(broker);
      detailError = null;
    } catch (err) {
      detailError =
        err.response?.data?.error ||
        err.message ||
        "Failed to load broker detail";
    }
  }

  return (
    <BrokerAnalyticsClient
      leaderboard={leaderboard}
      detail={detail}
      error={error}
      detailError={detailError}
      initialBroker={broker}
      initialPreset={preset}
      initialStartDate={startDate}
      initialEndDate={endDate}
      initialSort={sortBy}
      initialMetric={metric}
      initialLimit={detailLimit}
      initialExcludeSelfTrades={excludeSelfTrades !== "false"}
    />
  );
}
