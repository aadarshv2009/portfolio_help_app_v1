"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebarCollapsed } from "@/lib/clientStore";
import {
  OverviewIcon,
  MarketsIcon,
  PortfolioIcon,
  WatchlistIcon,
  ResearchIcon,
  RiskIcon,
  NewsIcon,
  SettingsIcon,
  ChevronLeftIcon,
} from "./icons";

const NAV = [
  { href: "/", label: "Overview", icon: OverviewIcon },
  { href: "/markets", label: "Markets", icon: MarketsIcon },
  { href: "/portfolio", label: "Portfolio", icon: PortfolioIcon },
  { href: "/watchlist", label: "Watchlist", icon: WatchlistIcon },
  { href: "/research/AAPL", label: "Stock Research", icon: ResearchIcon, matchPrefix: "/research" },
  { href: "/risk", label: "Risk Analytics", icon: RiskIcon },
  { href: "/news", label: "News", icon: NewsIcon },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { collapsed, setCollapsed } = useSidebarCollapsed();
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setNarrow(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setNarrow(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const effectiveCollapsed = collapsed || narrow;

  return (
    <aside
      className="flex h-full shrink-0 flex-col transition-[width] duration-200"
      style={{
        width: effectiveCollapsed ? 64 : 220,
        background: "var(--bg-surface)",
        borderRight: "1px solid var(--border-hairline)",
      }}
    >
      <div className="flex h-14 items-center px-4" style={{ borderBottom: "1px solid var(--border-hairline)" }}>
        {!effectiveCollapsed && <span className="text-sm font-semibold tracking-tight">Portfolio Coach</span>}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {NAV.map((item) => {
          const active = item.matchPrefix
            ? pathname.startsWith(item.matchPrefix)
            : pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="mb-0.5 flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors"
              style={{
                background: active ? "var(--accent-wash)" : "transparent",
                color: active ? "var(--accent)" : "var(--text-secondary)",
              }}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!effectiveCollapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {!narrow && (
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-11 items-center gap-2 px-4 text-xs"
          style={{ borderTop: "1px solid var(--border-hairline)", color: "var(--text-muted)" }}
        >
          <ChevronLeftIcon className="h-4 w-4 transition-transform" style={{ transform: collapsed ? "rotate(180deg)" : undefined }} />
          {!effectiveCollapsed && "Collapse"}
        </button>
      )}
    </aside>
  );
}
