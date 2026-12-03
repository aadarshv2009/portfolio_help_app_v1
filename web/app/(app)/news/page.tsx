"use client";

import { useEffect, useState } from "react";
import { useWatchlist, usePortfolioHoldings } from "@/lib/clientStore";
import Panel from "../../components/shell/Panel";
import NewsList from "../../components/news/NewsList";
import type { NewsItem } from "@/lib/alpaca";

export default function NewsPage() {
  const { tickers, hydrated: wlHydrated } = useWatchlist();
  const { holdings, hydrated: pfHydrated } = usePortfolioHoldings();
  const [mode, setMode] = useState<"mine" | "all">("mine");
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  const mySymbols = Array.from(new Set([...tickers, ...holdings.map((h) => h.ticker)]));

  useEffect(() => {
    if (!wlHydrated || !pfHydrated) return;
    if (mode === "mine" && mySymbols.length === 0) {
      setNews([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const symbolParam = mode === "mine" ? `&symbols=${mySymbols.join(",")}` : "";
    fetch(`/api/news?limit=20${symbolParam}`)
      .then((r) => r.json())
      .then((data) => setNews(data.news ?? []))
      .catch(() => setNews([]))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, wlHydrated, pfHydrated, mySymbols.join(",")]);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold">News</h1>
        <div className="flex gap-1 text-xs">
          <button
            onClick={() => setMode("mine")}
            className="rounded px-2.5 py-1 font-medium"
            style={{ background: mode === "mine" ? "var(--accent-wash)" : "transparent", color: mode === "mine" ? "var(--accent)" : "var(--text-secondary)" }}
          >
            My symbols
          </button>
          <button
            onClick={() => setMode("all")}
            className="rounded px-2.5 py-1 font-medium"
            style={{ background: mode === "all" ? "var(--accent-wash)" : "transparent", color: mode === "all" ? "var(--accent)" : "var(--text-secondary)" }}
          >
            All market news
          </button>
        </div>
      </div>
      <Panel>
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-md" style={{ background: "var(--bg-surface-raised)" }} />
            ))}
          </div>
        ) : (
          <NewsList
            items={news}
            emptyLabel={mode === "mine" ? "Add holdings or watchlist symbols to see relevant news." : "No recent news."}
          />
        )}
      </Panel>
    </div>
  );
}
