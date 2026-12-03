import React from "react";
import FetchTable from "./fetchtable";
import { SERVER_BASE_URL } from "@/app/config/constraints";
import { stock_latest_endpoint } from "../config/endpoint";
import Pagination from "@/components/Pagination/pagination";
import { requireFeature, authHeaders } from "@/app/lib/auth";
import { getMarketData } from "@/app/lib/marketData";
import { TTL } from "@/app/lib/serverCache";

export default async function Sharelist({ searchParams }) {
  const headers = await authHeaders();
  const searchparam = await searchParams;
  const search = searchparam?.search || "";
  const gainer = searchparam?.gainer || "";
  const page = parseInt(searchparam?.page || "1", 10);
  const date = searchparam?.date || "";
  const stockType = searchparam?.stock_type || "stock"; // Default to regular stocks

  let results = [];
  let count = 0;
  let totalPages = 1;

  const dataPromise = (async () => {
    try {
      // Build the query string with stock_type filter
      let url = `${SERVER_BASE_URL}${stock_latest_endpoint}?page=${page}&stock_type=${stockType}`;
      if (search) url += `&search=${search}`;
      if (gainer) url += `&gainer=${gainer}`;
      if (date) url += `&date=${date}`;

      return await getMarketData(url, headers, {
        ttl: date ? TTL.historical : TTL.market,
      });
    } catch (err) {
      console.error("Error fetching stock list:", err.message);
      return null;
    }
  })();

  const [, data] = await Promise.all([
    requireFeature("sharelist"),
    dataPromise,
  ]);

  if (data) {
    results = data.results || [];
    count = data.count || 0;

    // StockDataPagination defaults to 50 per page; using results.length breaks
    // the last page (it is shorter than the real page size).
    const pageSize = 50;
    totalPages = Math.ceil(count / pageSize) || 1;
  }

  return (
    <div className="space-y-6">
      <FetchTable 
        datas={results} 
        searchTerm={search} 
        gainer={gainer} 
        date={date} 
        stockType={stockType}
      />
      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} />
      )}
    </div>
  );
}
