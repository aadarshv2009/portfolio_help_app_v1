"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useWatchlist, usePortfolioHoldings } from "@/lib/clientStore";
import { formatPercent } from "@/lib/format";
import { BellIcon } from "./icons";

const ALERT_THRESHOLD = 0.03;

type Alert = { ticker: string; changePct: number };

export default function NotificationsMenu() {
  const { tickers, hydrated: wlHydrated } = useWatchlist();
  const { holdings, hydrated: pfHydrated } = usePortfolioHoldings();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [open, setOpen] = useState(false);

  const allTickers = Array.from(new Set([...tickers, ...holdings.map((h) => h.ticker)]));

  useEffect(() => {
    if (!wlHydrated || !pfHydrated || allTickers.length === 0) return;
    let cancelled = false;

    async function poll() {
      try {
        const res = await fetch(`/api/snapshots?symbols=${allTickers.join(",")}`);
        const data = await res.json();
        if (cancelled) return;
        const next: Alert[] = Object.values(data.snapshots ?? {})
          .filter((s: unknown): s is { symbol: string; changePct: number | null } => {
            const snap = s as { changePct: number | null };
            return snap.changePct != null && Math.abs(snap.changePct) >= ALERT_THRESHOLD;
          })
          .map((s) => ({ ticker: s.symbol, changePct: s.changePct as number }));
        setAlerts(next);
      } catch {
        // stay quiet — notifications are a nice-to-have, not critical path
      }
    }

    poll();
    const id = setInterval(poll, 60_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wlHydrated, pfHydrated, allTickers.join(",")]);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="relative flex h-8 w-8 items-center justify-center rounded-md"
        style={{ color: "var(--text-secondary)" }}
        aria-label="Notifications"
      >
        <BellIcon className="h-4 w-4" />
        {alerts.length > 0 && (
          <span
            className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full"
            style={{ background: "var(--loss)" }}
          />
        )}
      </button>
      {open && (
        <div
          className="absolute right-0 top-full z-30 mt-1.5 w-72 overflow-hidden rounded-md"
          style={{ background: "var(--bg-surface-raised)", border: "1px solid var(--border-hairline)" }}
        >
          <div className="px-3 py-2 text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
            Price moves ≥ {(ALERT_THRESHOLD * 100).toFixed(0)}% today
          </div>
          {allTickers.length === 0 && (
            <div className="px-3 py-3 text-xs" style={{ color: "var(--text-muted)" }}>
              Add tickers to your watchlist or portfolio to get alerts.
            </div>
          )}
          {allTickers.length > 0 && alerts.length === 0 && (
            <div className="px-3 py-3 text-xs" style={{ color: "var(--text-muted)" }}>
              Nothing moving beyond the threshold right now.
            </div>
          )}
          {alerts.map((a) => (
            <Link
              key={a.ticker}
              href={`/research/${a.ticker}`}
              className="flex items-center justify-between px-3 py-2 text-sm"
              onMouseDown={(e) => e.preventDefault()}
            >
              <span className="font-semibold">{a.ticker}</span>
              <span className="num" style={{ color: a.changePct >= 0 ? "var(--gain)" : "var(--loss)" }}>
                {formatPercent(a.changePct)}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
