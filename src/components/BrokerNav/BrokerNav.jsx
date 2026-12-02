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
    <div className="flex items-center gap-1 p-1 rounded-xl w-fit bg-[var(--background-tertiary)]">
      {TABS.map((tab) => {
        const active = pathname === tab.href || pathname?.startsWith(`${tab.href}/`);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              active
                ? "bg-[var(--background-secondary)] text-[var(--foreground)] shadow-sm"
                : "text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
            }`}
          >
            <Icon className="w-4 h-4" />
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
