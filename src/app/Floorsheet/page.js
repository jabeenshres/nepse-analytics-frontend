import FloorsheetClient from "./FloorsheetClient";
import { SERVER_BASE_URL } from "../config/constraints";
import { floorsheet_data_endpoint } from "../config/endpoint";
import axios from "axios";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { fetchSymbolIndex } from "@/app/lib/symbols";

const DEFAULT_PRESET = "today";
const PAGE_SIZES = [50, 100, 250, 500];

export default async function FloorsheetPage({ searchParams }) {
  await requireFeature("floorsheet");
  const headers = await authHeaders();
  const params = await searchParams;

  const symbol = (params?.symbol || "").toUpperCase();
  const presetParam = params?.preset || "";
  const startDate = params?.start_date || "";
  const endDate = params?.end_date || "";

  const requestedSize = parseInt(params?.page_size || "100", 10);
  const pageSize = PAGE_SIZES.includes(requestedSize) ? requestedSize : 100;
  const requestedPage = parseInt(params?.page || "1", 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const {
    symbols,
    suggested,
    error: symbolsError,
  } = await fetchSymbolIndex(headers);

  const preset =
    presetParam || (startDate || endDate ? "custom" : DEFAULT_PRESET);

  let data = null;
  let error = null;

  if (symbol) {
    try {
      const query = new URLSearchParams({
        symbol,
        preset,
        page: String(page),
        page_size: String(pageSize),
      });

      if (preset === "custom") {
        if (startDate) query.set("start_date", startDate);
        if (endDate) query.set("end_date", endDate);
      }

      const res = await axios.get(
        `${SERVER_BASE_URL}${floorsheet_data_endpoint}?${query.toString()}`,
        { headers, timeout: 12000 }
      );
      data = res.data;
    } catch (err) {
      error =
        err.response?.data?.error ||
        err.message ||
        "Failed to load floorsheet data";
    }
  }

  return (
    <FloorsheetClient
      data={data}
      error={error}
      symbols={symbols}
      suggested={suggested}
      indexError={symbolsError}
      initialSymbol={symbol}
      initialPreset={preset}
      initialStartDate={startDate}
      initialEndDate={endDate}
      initialPage={page}
      initialPageSize={pageSize}
      pageSizes={PAGE_SIZES}
    />
  );
}
