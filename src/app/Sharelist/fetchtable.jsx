"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { FiSearch, FiTrendingUp, FiTrendingDown, FiCalendar, FiFilter, FiX, FiStar } from "react-icons/fi";
import PageHeader from "@/components/ui/PageHeader";
import SecurityTypeFilter from "@/components/ui/SecurityTypeFilter";
import { downloadCsv } from "@/app/lib/exportCsv";

const STOCK_TYPES = [
  { value: "stock", label: "Stocks" },
  { value: "mutual_fund", label: "Mutual Funds" },
  { value: "debenture", label: "Debentures" },
  { value: "all", label: "All Types" },
];

export default function FetchTable({
  datas,
  searchTerm: initialSearchTerm,
  gainer: initialGainer,
  date: initialDate,
  stockType: initialStockType = "stock",
  sector: initialSector = "",
  watchlistIds: initialWatchlistIds = {},
}) {
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm || "");
  const [gainer, setGainer] = useState(initialGainer === "1");
  const [isChecklistChecked, setIsChecklistChecked] = useState(initialGainer === "1" || initialGainer === "0");
  const [selectedDate, setSelectedDate] = useState(initialDate || "");
  const [stockType, setStockType] = useState(initialStockType);
  const [sector, setSector] = useState(initialSector);
  const [watchlist, setWatchlist] = useState(initialWatchlistIds || {});
  const [sortKey, setSortKey] = useState("");
  const [sortDir, setSortDir] = useState("desc");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const navigate = (url) => startTransition(() => router.push(url));

  const buildQueryString = (updates = {}) => {
    const params = new URLSearchParams();
    
    const finalStockType = updates.stockType !== undefined ? updates.stockType : stockType;
    const finalSearch = updates.search !== undefined ? updates.search : searchTerm;
    const finalDate = updates.date !== undefined ? updates.date : selectedDate;
    const finalGainer = updates.gainer !== undefined ? updates.gainer : (isChecklistChecked ? (gainer ? "1" : "0") : "");
    const finalSector = updates.sector !== undefined ? updates.sector : sector;
    
    if (finalStockType && finalStockType !== "stock") params.set("stock_type", finalStockType);
    if (finalStockType === "stock") params.set("stock_type", "stock"); // Always include for stocks too
    if (finalSearch) params.set("search", finalSearch);
    if (finalDate) params.set("date", finalDate);
    if (finalGainer) params.set("gainer", finalGainer);
    if (finalSector) params.set("sector", finalSector);
    
    return params.toString();
  };

  const handleSearch = () => {
    const query = buildQueryString({ search: searchTerm });
    navigate(`/Sharelist?${query}`);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  const handleGainerToggle = (isChecked) => {
    setGainer(isChecked);
    const query = buildQueryString({ gainer: isChecked ? "1" : "0" });
    navigate(`/Sharelist?${query}`);
  };

  const handleChecklistToggle = (isChecked) => {
    setIsChecklistChecked(isChecked);
    if (!isChecked) {
      setGainer(false);
      const params = new URLSearchParams();
      if (stockType) params.set("stock_type", stockType);
      if (searchTerm) params.set("search", searchTerm);
      if (selectedDate) params.set("date", selectedDate);
      navigate(`/Sharelist?${params.toString()}`);
    }
  };

  const handleDateChange = (event) => {
    const newDate = event.target.value;
    setSelectedDate(newDate);
    const query = buildQueryString({ date: newDate });
    navigate(`/Sharelist?${query}`);
  };

  const handleStockTypeChange = (newType) => {
    setStockType(newType);
    const query = buildQueryString({ stockType: newType });
    navigate(`/Sharelist?${query}`);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedDate("");
    setGainer(false);
    setIsChecklistChecked(false);
    setStockType("stock");
    setSector("");
    navigate("/Sharelist?stock_type=stock");
  };

  const formatPrice = (price) => {
    if (!price) return "N/A";
    return parseFloat(price).toLocaleString("en-NP", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Use percentage_change from API (calculated correctly on backend)
  // Fallback calculation using previous_day_close_price if API doesn't provide it
  const calculateChange = (data) => {
    // First try to use percentage_change from API
    if (data?.percentage_change !== null && data?.percentage_change !== undefined) {
      return parseFloat(data.percentage_change);
    }
    // Fallback: use previous_day_close_price (correct formula)
    if (data?.close_price && data?.previous_day_close_price && data.previous_day_close_price > 0) {
      return ((parseFloat(data.close_price) - parseFloat(data.previous_day_close_price)) / parseFloat(data.previous_day_close_price)) * 100;
    }
    return null;
  };

  const hasFilters = searchTerm || selectedDate || isChecklistChecked || stockType !== "stock";

  const sortedDatas = (() => {
    const rows = [...(datas || [])];
    if (!sortKey) return rows;
    const value = (row) => {
      if (sortKey === "symbol") return row.symbol || "";
      if (sortKey === "close") return Number(row.data?.[0]?.close_price || 0);
      return Number(row.percentage_change ?? row.data?.[0]?.percentage_change ?? 0);
    };
    rows.sort((a, b) => {
      const av = value(a);
      const bv = value(b);
      if (av === bv) return 0;
      return (av > bv ? 1 : -1) * (sortDir === "asc" ? 1 : -1);
    });
    return rows;
  })();

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const toggleWatchlist = async (stockId, event) => {
    event.stopPropagation();
    const existing = watchlist[stockId];
    try {
      if (existing) {
        const response = await fetch(`/api/watchlist/${existing}`, { method: "DELETE" });
        if (!response.ok) throw new Error("Could not remove from watchlist.");
        setWatchlist((current) => {
          const next = { ...current };
          delete next[stockId];
          return next;
        });
      } else {
        const response = await fetch("/api/watchlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stock: stockId }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Could not add to watchlist.");
        setWatchlist((current) => ({ ...current, [stockId]: data.id }));
      }
    } catch (err) {
      console.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Prices"
        subtitle={`View and analyze ${
          stockType === "all"
            ? "all securities"
            : STOCK_TYPES.find((t) => t.value === stockType)?.label.toLowerCase()
        } on Nepal Stock Exchange`}
        actions={
          <button
            type="button"
            className="btn-secondary"
            disabled={!datas?.length}
            onClick={() =>
              downloadCsv(
                "stock-prices",
                [
                  { label: "Symbol", key: "symbol" },
                  { label: "Company", key: "security_name" },
                  { label: "Open", value: (row) => row.data?.[0]?.open_price },
                  { label: "High", value: (row) => row.data?.[0]?.high_price },
                  { label: "Low", value: (row) => row.data?.[0]?.low_price },
                  { label: "Close", value: (row) => row.data?.[0]?.close_price },
                  { label: "LTP", value: (row) => row.data?.[0]?.last_updated_price },
                  { label: "Change %", key: "percentage_change" },
                ],
                datas
              )
            }
          >
            CSV
          </button>
        }
      />

      {/* Security type */}
      <div className="card-compact">
        <SecurityTypeFilter
          value={stockType}
          onChange={handleStockTypeChange}
          options={STOCK_TYPES}
        />
      </div>

      {/* Other Filters */}
      <div className="card-compact">
        <div className="flex flex-wrap items-center gap-4">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]" />
            <input
              type="text"
              placeholder="Search by symbol or company name..."
              className="input-field pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={handleKeyPress}
            />
          </div>

          {/* Date Filter */}
          <div className="relative">
            <FiCalendar className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]" />
            <input
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              className="input-field pl-10 w-44"
            />
          </div>

          <div className="relative">
            <FiFilter className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]" />
            <input
              type="text"
              placeholder="Sector"
              className="input-field pl-10 w-40"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              onKeyPress={handleKeyPress}
            />
          </div>

          {/* Gainer/Loser Toggle */}
          <div className="flex items-center gap-4 px-4 py-2 rounded-lg bg-[var(--background-secondary)]">
            <div className="flex items-center gap-2">
              <FiFilter className="text-[var(--foreground-muted)]" />
              <span className="text-sm">Filter:</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isChecklistChecked}
                  onChange={(e) => handleChecklistToggle(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-[var(--background-tertiary)] rounded-full peer peer-checked:bg-[var(--color-accent)] transition-colors">
                  <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform ${isChecklistChecked ? "translate-x-4" : "translate-x-0.5"}`} />
                </div>
              </label>
            </div>

            {isChecklistChecked && (
              <div className="flex items-center gap-2 border-l border-[var(--border-color)] pl-4">
                <span className={`text-sm ${gainer ? "text-[var(--color-success)]" : "text-[var(--color-danger)]"}`}>
                  {gainer ? "Gainers" : "Losers"}
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gainer}
                    onChange={(e) => handleGainerToggle(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className={`w-9 h-5 rounded-full transition-colors ${gainer ? "bg-[var(--color-success)]" : "bg-[var(--color-danger)]"}`}>
                    <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform ${gainer ? "translate-x-4" : "translate-x-0.5"}`} />
                  </div>
                </label>
              </div>
            )}
          </div>

          {/* Search Button */}
          <button onClick={handleSearch} className="btn-primary">
            Search
          </button>

          {/* Clear Filters */}
          {hasFilters && (
            <button onClick={clearFilters} className="btn-secondary flex items-center gap-2">
              <FiX className="w-4 h-4" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className={`card overflow-hidden ${isPending ? "opacity-60 transition-opacity" : ""}`}>
        <div className="overflow-x-auto">
          <table className="table-modern">
            <thead>
              <tr>
                <th aria-label="Watchlist" />
                <th>Symbol</th>
                <th>Company Name</th>
                <th className="text-right">Open</th>
                <th className="text-right">High</th>
                <th className="text-right">Low</th>
                <th className="text-right">
                  <button type="button" onClick={() => toggleSort("close")} className="hover:text-[var(--foreground)]">
                    Close {sortKey === "close" ? (sortDir === "asc" ? "▲" : "▼") : ""}
                  </button>
                </th>
                <th className="text-right">LTP</th>
                <th className="text-right">
                  <button type="button" onClick={() => toggleSort("change")} className="hover:text-[var(--foreground)]">
                    Change {sortKey === "change" ? (sortDir === "asc" ? "▲" : "▼") : ""}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {datas?.length > 0 ? (
                sortedDatas.map((stock, index) => {
                  const data = stock.data?.[0];
                  // Use percentage_change from API (preferred) or calculate from data
                  const change = stock.percentage_change ?? data?.percentage_change ?? calculateChange(data);
                  const isGain = change !== null && change > 0;

                  return (
                    <tr
                      key={stock.id}
                      className={`cursor-pointer ${isGain ? "row-gain" : "row-loss"}`}
                      onClick={() => navigate(`/Sharelist/${stock.id}`)}
                      style={{ animationDelay: `${index * 20}ms` }}
                    >
                      <td>
                        <button
                          type="button"
                          onClick={(event) => toggleWatchlist(stock.id, event)}
                          className={`btn-icon ${watchlist[stock.id] ? "text-[var(--color-warning)]" : "text-[var(--foreground-muted)]"}`}
                          aria-label={watchlist[stock.id] ? `Remove ${stock.symbol} from watchlist` : `Add ${stock.symbol} to watchlist`}
                        >
                          <FiStar className="h-4 w-4" fill={watchlist[stock.id] ? "currentColor" : "none"} />
                        </button>
                      </td>
                      <td>
                        <span className="font-semibold">{stock.symbol}</span>
                      </td>
                      <td>
                        <span className="text-[var(--foreground-secondary)] truncate block max-w-[200px]">
                          {stock.security_name}
                        </span>
                      </td>
                      <td className="text-right number-mono">{formatPrice(data?.open_price)}</td>
                      <td className="text-right number-mono">{formatPrice(data?.high_price)}</td>
                      <td className="text-right number-mono">{formatPrice(data?.low_price)}</td>
                      <td className="text-right number-mono font-semibold">{formatPrice(data?.close_price)}</td>
                      <td className="text-right number-mono">{formatPrice(data?.last_updated_price)}</td>
                      <td className="text-right">
                        {change !== null ? (
                          <span className={`inline-flex items-center gap-1 ${isGain ? "badge-gain" : "badge-loss"}`}>
                            {isGain ? <FiTrendingUp className="w-3 h-3" /> : <FiTrendingDown className="w-3 h-3" />}
                            {isGain ? "+" : ""}{change.toFixed(2)}%
                          </span>
                        ) : (
                          <span className="text-[var(--foreground-muted)]">N/A</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="text-center py-12">
                    <FiSearch className="w-12 h-12 mx-auto mb-4 text-[var(--foreground-muted)]" />
                    <h3 className="text-lg font-semibold mb-2">No Results Found</h3>
                    <p className="text-[var(--foreground-muted)]">
                      Try adjusting your filters or search criteria
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
