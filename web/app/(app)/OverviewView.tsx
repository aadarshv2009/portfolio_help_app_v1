"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePortfolioHoldings, useWatchlist } from "@/lib/clientStore";
import Panel from "../components/shell/Panel";
import IndexTile from "../components/markets/IndexTile";
import MoversList from "../components/markets/MoversList";
import SectorHeatmap from "../components/markets/SectorHeatmap";
import WatchlistTable from "../components/watchlist/WatchlistTable";
import NewsList from "../components/news/NewsList";
import PriorityAlerts from "../components/news/PriorityAlerts";
import GrowthChart from "../components/GrowthChart";
import PriceChange from "../components/shell/PriceChange";
import { formatUSD, timeAgo } from "@/lib/format";
import type { Snapshot, NewsItem } from "@/lib/alpaca";
import type { Metrics } from "@/lib/portfolioEngine";

const INDEX_PROXIES = ["SPY", "QQQ", "DIA", "IWM"];

export default function OverviewView() {
  const { holdings, hydrated: pfHydrated } = usePortfolioHoldings();
  const { tickers: watchlistTickers, hydrated: wlHydrated } = useWatchlist();

  const [portfolioResult, setPortfolioResult] = useState<{ metrics: Metrics; totalValue: number; weights: Record<string, number> } | null>(null);
  const [snapshots, setSnapshots] = useState<Record<string, Snapshot>>({});
  const [sectors, setSectors] = useState<Record<string, string>>({});
  const [news, setNews] = useState<NewsItem[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const myTickers = useMemo(
    () => Array.from(new Set([...holdings.map((h) => h.ticker), ...watchlistTickers])),
    [holdings, watchlistTickers]
  );

  useEffect(() => {
    if (!pfHydrated || holdings.length === 0) return;
    fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ holdings }),
    })
      .then((r) => r.json())
      .then((data) => setPortfolioResult(data.error ? null : data))
      .catch(() => setPortfolioResult(null));
  }, [pfHydrated, holdings]);

  useEffect(() => {
    if (!pfHydrated || !wlHydrated) return;
    const allSymbols = Array.from(new Set([...myTickers, ...INDEX_PROXIES]));
    if (allSymbols.length === 0) return;

    function poll() {
      fetch(`/api/snapshots?symbols=${allSymbols.join(",")}`)
        .then((r) => r.json())
        .then((data) => {
          setSnapshots(data.snapshots ?? {});
          setLastUpdated(data.fetchedAt ?? new Date().toISOString());
        })
        .catch(() => {});
    }
    poll();
    const id = setInterval(poll, 30_000);
    return () => clearInterval(id);
  }, [pfHydrated, wlHydrated, myTickers]);

  useEffect(() => {
    if (myTickers.length === 0) {
      setSectors({});
      return;
    }
    Promise.all(
      myTickers.map((t) =>
        fetch(`/api/fundamentals?symbol=${t}`)
          .then((r) => r.json())
          .then((d) => [t, d.fundamentals?.sector ?? "Unknown"] as const)
          .catch(() => [t, "Unknown"] as const)
      )
    ).then((pairs) => setSectors(Object.fromEntries(pairs)));
  }, [myTickers]);

  useEffect(() => {
    const symbolParam = myTickers.length > 0 ? `&symbols=${myTickers.join(",")}` : "";
    fetch(`/api/news?limit=6${symbolParam}`)
      .then((r) => r.json())
      .then((d) => setNews(d.news ?? []))
      .catch(() => setNews([]));
  }, [myTickers]);

  const portfolioSnapshotEntries = holdings.map((h) => snapshots[h.ticker]).filter(Boolean) as Snapshot[];
  const weightedChangePct =
    portfolioResult && portfolioSnapshotEntries.length > 0
      ? holdings.reduce((sum, h) => {
          const w = portfolioResult.weights[h.ticker] ?? 0;
          const pct = snapshots[h.ticker]?.changePct ?? 0;
          return sum + w * pct;
        }, 0)
      : null;

  const movers: Record<string, Snapshot> = {};
  for (const t of myTickers) if (snapshots[t]) movers[t] = snapshots[t];

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Overview</h1>
        {lastUpdated && (
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>
            Updated {timeAgo(lastUpdated)}
          </span>
        )}
      </div>

      {pfHydrated && holdings.length === 0 ? (
        <Panel>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            You haven&apos;t added any holdings yet.{" "}
            <Link href="/portfolio" style={{ color: "var(--accent)" }}>
              Add your portfolio
            </Link>{" "}
            to see it here.
          </p>
        </Panel>
      ) : portfolioResult ? (
        <Panel>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                Portfolio value
              </div>
              <div className="num text-3xl font-semibold">{formatUSD(portfolioResult.totalValue)}</div>
              <div className="mt-1">
                <PriceChange
                  changeAbs={weightedChangePct != null ? portfolioResult.totalValue * weightedChangePct : null}
                  changePct={weightedChangePct}
                />
              </div>
            </div>
            <Link href="/portfolio" className="text-sm font-medium" style={{ color: "var(--accent)" }}>
              View portfolio →
            </Link>
          </div>
          <div className="mt-4">
            <GrowthChart data={portfolioResult.metrics.cumulativeGrowth} />
          </div>
        </Panel>
      ) : (
        <div className="h-48 animate-pulse rounded-lg" style={{ background: "var(--bg-surface)" }} />
      )}

      <Panel
        title="Portfolio alerts"
        action={
          <Link href="/news" className="text-xs font-medium" style={{ color: "var(--accent)" }}>
            Archive →
          </Link>
        }
      >
        <PriorityAlerts />
      </Panel>

      <div>
        <div className="mb-2 text-sm font-semibold">Major indices (ETF proxies)</div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {INDEX_PROXIES.map((symbol) => (
            <IndexTile key={symbol} symbol={symbol} snapshot={snapshots[symbol] ?? null} />
          ))}
        </div>
      </div>

      <Panel
        title="Watchlist"
        action={
          <Link href="/watchlist" className="text-xs font-medium" style={{ color: "var(--accent)" }}>
            View all →
          </Link>
        }
      >
        {wlHydrated ? <WatchlistTable tickers={watchlistTickers.slice(0, 5)} compact /> : null}
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Movers (your symbols)">
          <MoversList snapshots={movers} />
        </Panel>
        <Panel title="Sector performance (your symbols)">
          <SectorHeatmap sectors={sectors} snapshots={snapshots} />
        </Panel>
      </div>

      <Panel
        title="Recent news"
        action={
          <Link href="/news" className="text-xs font-medium" style={{ color: "var(--accent)" }}>
            More →
          </Link>
        }
      >
        <NewsList items={news} />
      </Panel>
    </div>
  );
}
