"use client";

import { useEffect, useMemo, useState } from "react";
import Panel from "../../../components/shell/Panel";
import StockHeader from "../../../components/research/StockHeader";
import RangeTabs from "../../../components/research/RangeTabs";
import KeyStats from "../../../components/research/KeyStats";
import CompanyOverview from "../../../components/research/CompanyOverview";
import WatchlistButton from "../../../components/research/WatchlistButton";
import NewsList from "../../../components/news/NewsList";
import PriceChart, { type ChartKind } from "../../../components/charts/PriceChart";
import type { Bar, Snapshot, NewsItem } from "@/lib/alpaca";
import type { Fundamentals } from "@/lib/fundamentals";
import type { ChartRange } from "@/lib/ranges";

export default function ResearchView({ symbol }: { symbol: string }) {
  const [range, setRange] = useState<ChartRange>("3M");
  const [chartKind, setChartKind] = useState<ChartKind>("candlestick");
  const [bars, setBars] = useState<Bar[]>([]);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [fundamentals, setFundamentals] = useState<Fundamentals | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [barsNote, setBarsNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch(`/api/snapshots?symbols=${symbol}`).then((r) => r.json()),
      fetch(`/api/fundamentals?symbol=${symbol}`).then((r) => r.json()),
      fetch(`/api/news?symbols=${symbol}&limit=8`).then((r) => r.json()),
    ])
      .then(([snapRes, fundRes, newsRes]) => {
        if (cancelled) return;
        setSnapshot(snapRes.snapshots?.[symbol] ?? null);
        setFundamentals(fundRes.fundamentals ?? null);
        setNews(newsRes.news ?? []);
      })
      .catch(() => {
        if (!cancelled) setError("Some data couldn't be loaded.");
      });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setBarsNote(null);
    fetch(`/api/bars?symbol=${symbol}&range=${range}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.error) {
          setError(data.error);
          setBars([]);
        } else {
          setBars(data.bars ?? []);
          if ((data.bars ?? []).length === 0) {
            setBarsNote(`No price data available for ${symbol} in this range.`);
          } else if (range === "MAX" || range === "5Y") {
            const first = new Date(data.bars[0].t);
            const years = (Date.now() - first.getTime()) / (365 * 24 * 60 * 60 * 1000);
            if (years < (range === "5Y" ? 4.5 : 1)) {
              setBarsNote(`Only about ${years.toFixed(1)} years of history available for ${symbol}.`);
            }
          }
        }
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load the price chart.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol, range]);

  const relevantNews = useMemo(() => news, [news]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4">
      <Panel>
        <div className="flex items-start justify-between gap-4">
          <StockHeader symbol={symbol} longName={fundamentals?.longName ?? null} logoUrl={fundamentals?.logoUrl ?? null} snapshot={snapshot} />
          <WatchlistButton symbol={symbol} />
        </div>
      </Panel>

      <Panel>
        <div className="mb-3 flex items-center justify-between">
          <RangeTabs value={range} onChange={setRange} />
          <div className="flex gap-1 text-xs">
            {(["candlestick", "line"] as ChartKind[]).map((k) => (
              <button
                key={k}
                onClick={() => setChartKind(k)}
                className="rounded px-2 py-1 font-medium capitalize"
                style={{
                  background: chartKind === k ? "var(--bg-surface-raised)" : "transparent",
                  color: chartKind === k ? "var(--text-primary)" : "var(--text-muted)",
                  border: "1px solid var(--border-hairline)",
                }}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
        <div style={{ height: 420 }}>
          {loading ? (
            <div className="h-full w-full animate-pulse rounded-md" style={{ background: "var(--bg-surface-raised)" }} />
          ) : bars.length > 0 ? (
            <PriceChart bars={bars} kind={chartKind} />
          ) : (
            <div className="flex h-full items-center justify-center text-sm" style={{ color: "var(--text-muted)" }}>
              {error ?? "No data to display."}
            </div>
          )}
        </div>
        {barsNote && (
          <p className="mt-2 text-xs" style={{ color: "var(--warning)" }}>
            {barsNote}
          </p>
        )}
      </Panel>

      <Panel title="Key statistics">
        <KeyStats snapshot={snapshot} fundamentals={fundamentals} />
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="About">
          <CompanyOverview fundamentals={fundamentals} />
        </Panel>
        <Panel title="News">
          <NewsList items={relevantNews} emptyLabel={`No recent news for ${symbol}.`} />
        </Panel>
      </div>
    </div>
  );
}
