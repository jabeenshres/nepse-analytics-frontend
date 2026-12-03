// Presentation registry for sidebar destinations.
//
// Keys MUST match accounts/access_config.py on the backend. The backend returns the
// keys a user may access; this file only decides how they are displayed and grouped.
// Order here is the order shown in the sidebar.

export const SIDEBAR_SECTIONS = [
  { key: "market", label: "Market", hint: "Overview and live data" },
  { key: "analysis", label: "Analysis", hint: "Deeper research tools" },
  { key: "info", label: "Info" },
  { key: "admin", label: "Admin" },
];

export const FEATURES = [
  { key: "dashboard", label: "Dashboard", path: "/", icon: "Home", section: "market" },
  { key: "indices", label: "NEPSE Indices", path: "/Indices", icon: "Globe", section: "market" },
  { key: "sharelist", label: "Stock Prices", path: "/Sharelist", icon: "Chart", section: "market" },
  { key: "top_stocks", label: "Top Stocks", path: "/TopStocks", icon: "TrendingUp", section: "market" },
  { id: "volume_spikes", key: "top_stocks", label: "Volume Spikes", path: "/VolumeSpikes", icon: "TrendingUp", section: "analysis" },
  { id: "unusual_activity", key: "top_stocks", label: "Unusual Activity", path: "/UnusualActivity", icon: "Filter", section: "analysis" },
  { id: "leaders", key: "top_stocks", label: "Leaders", path: "/Leaders", icon: "TrendingUp", section: "analysis" },
  { id: "compare_stocks", key: "sharelist", label: "Compare Stocks", path: "/Compare", icon: "Globe", section: "analysis" },
  { key: "portfolio", label: "Portfolio", path: "/Portfolio", icon: "Chart", section: "analysis" },
  { key: "watchlist", label: "Watchlist", path: "/Watchlist", icon: "List", section: "analysis" },
  { key: "screener", label: "Screener", path: "/Screener", icon: "Filter", section: "analysis" },
  { key: "broker_holdings", label: "Broker Analytics", path: "/BrokerHoldings", icon: "Broker", section: "analysis" },
  { key: "floorsheet", label: "Floorsheet", path: "/Floorsheet", icon: "List", section: "analysis" },
  { key: "about", label: "About", path: "/About", icon: "Info", section: "info" },
  { key: "download", label: "Download Data", path: "/Download", icon: "Download", section: "admin" },
  { key: "users", label: "Users", path: "/Users", icon: "Users", section: "admin" },
];

// Routes reachable without a token. Keep in sync with middleware.js.
export const PUBLIC_PATHS = ["/Login", "/Signup", "/About"];

export function isPublicPath(pathname) {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

export function featuresForSidebar(allowedKeys = []) {
  const allowed = new Set(allowedKeys);
  return FEATURES.filter((feature) => allowed.has(feature.key));
}
