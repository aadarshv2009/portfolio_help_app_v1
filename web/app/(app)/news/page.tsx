"use client";

import { useEffect, useState } from "react";
import { useWatchlist, usePortfolioHoldings } from "@/lib/clientStore";
import Panel from "../../components/shell/Panel";
import NewsList from "../../components/news/NewsList";
import ArchiveSearch from "../../components/news/ArchiveSearch";
import type { NewsItem } from "@/lib/alpaca";

type Mode = "mine" | "all" | "archive";

const TABS: { id: Mode; label: string }[] = [
  { id: "mine", label: "My symbols" },
  { id: "all", label: "All market news" },
  { id: "archive", label: "Archive" },
];

export default function NewsPage() {
  const { tickers, hydrated: wlHydrated } = useWatchlist();
  const { holdings, hydrated: pfHydrated } = usePortfolioHoldings();
  const [mode, setMode] = useState<Mode>("mine");
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  const mySymbols = Array.from(new Set([...tickers, ...holdings.map((h) => h.ticker)]));

  useEffect(() => {
    if (mode === "archive") return;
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
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setMode(t.id)}
              className="rounded px-2.5 py-1 font-medium"
              style={{
                background: mode === t.id ? "var(--accent-wash)" : "transparent",
                color: mode === t.id ? "var(--accent)" : "var(--text-secondary)",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <Panel>
        {mode === "archive" ? (
          <ArchiveSearch />
        ) : loading ? (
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
