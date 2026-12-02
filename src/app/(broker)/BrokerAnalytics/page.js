import BrokerAnalyticsClient from "./BrokerAnalyticsClient";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import {
  broker_analytics_detail_endpoint,
  broker_analytics_leaderboard_endpoint,
} from "@/app/config/endpoint";
import axios from "axios";
import { requireFeature, authHeaders } from "@/app/lib/auth";

const DEFAULT_PRESET = "today";
const DEFAULT_SORT = "turnover";
const DEFAULT_METRIC = "quantity";

export default async function BrokerAnalyticsPage({ searchParams }) {
  await requireFeature("broker_holdings");
  const headers = await authHeaders();
  const params = await searchParams;

  const presetParam = params?.preset || "";
  const startDate = params?.start_date || "";
  const endDate = params?.end_date || "";
  const sortBy = params?.sort || DEFAULT_SORT;
  const metric = params?.metric || DEFAULT_METRIC;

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

  let leaderboard = null;
  let error = null;

  try {
    const res = await axios.get(
      `${SERVER_BASE_URL}${broker_analytics_leaderboard_endpoint}?${buildQuery({
        sort: sortBy,
        limit: 100,
      })}`,
      { headers, timeout: 15000 }
    );
    leaderboard = res.data;
  } catch (err) {
    error =
      err.response?.data?.error ||
      err.message ||
      "Failed to load broker leaderboard";
  }

  // Auto-select the top broker so the page has content on first load.
  const broker =
    Number.isFinite(requestedBroker) && requestedBroker > 0
      ? requestedBroker
      : leaderboard?.brokers?.[0]?.broker || null;

  let detail = null;
  let detailError = null;

  if (broker) {
    try {
      const res = await axios.get(
        `${SERVER_BASE_URL}${broker_analytics_detail_endpoint}?${buildQuery({
          broker,
          metric,
          limit: detailLimit,
        })}`,
        { headers, timeout: 15000 }
      );
      detail = res.data;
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
    />
  );
}
