"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FiActivity,
  FiAlertTriangle,
  FiFilter,
  FiGrid,
  FiPieChart,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";

const TABS = [
  { href: "/BrokerHoldings", label: "Holdings", icon: FiUsers },
  { href: "/BrokerAnalytics", label: "Analytics", icon: FiActivity },
  { href: "/BrokerStreaks", label: "Streaks", icon: FiActivity },
  { href: "/BrokerConcentration", label: "Concentration", icon: FiFilter },
  { href: "/BrokerFlow", label: "Stock flow", icon: FiTrendingUp },
  { href: "/BrokerCompare", label: "Compare", icon: FiUsers },
  { href: "/BrokerMatrix", label: "Matrix", icon: FiGrid },
  { href: "/BrokerMarketShare", label: "Market share", icon: FiPieChart },
  { href: "/SelfTrades", label: "Self-trades", icon: FiAlertTriangle },
];

export default function BrokerNav() {
  const pathname = usePathname();

  return (
    <div className="tab-group w-fit max-w-full overflow-x-auto">
      {TABS.map((tab) => {
        const active = pathname === tab.href || pathname?.startsWith(`${tab.href}/`);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`tab-item whitespace-nowrap ${active ? "active" : ""}`}
          >
            <Icon className="h-4 w-4" />
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
