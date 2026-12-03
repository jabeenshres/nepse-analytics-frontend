"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiActivity, FiUsers } from "react-icons/fi";

const TABS = [
  { href: "/BrokerHoldings", label: "Holdings", icon: FiUsers },
  { href: "/BrokerAnalytics", label: "Analytics", icon: FiActivity },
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
            className={`tab-item ${active ? "active" : ""}`}
          >
            <Icon className="h-4 w-4" />
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
