import { getNews as getAlpacaNews } from "@/lib/alpaca";
import { fetchMarketauxNews, fetchFinnhubNews, fetchCurrentsNews } from "./clients";
import type { NewsItem } from "./types";

function normalizeUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.hostname.replace(/^www\./, "")}${u.pathname}`.replace(/\/$/, "").toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}

/**
 * Fetches news from every configured source (Alpaca, Marketaux, Finnhub, Currents API) in
 * parallel, merges them, drops duplicate stories (same URL), and returns the most recent
 * `limit` articles. A provider that errors or isn't configured just contributes nothing —
 * it never blocks the others or fabricates a result.
 */
export async function getAggregatedNews(tickers: string[], limit: number): Promise<NewsItem[]> {
  const sources = await Promise.allSettled([
    getAlpacaNews(tickers, limit).then((items) =>
      items.map((a) => ({ ...a, id: String(a.id), provider: "alpaca" }) satisfies NewsItem)
    ),
    fetchMarketauxNews(tickers, limit),
    fetchFinnhubNews(tickers, limit),
    fetchCurrentsNews(tickers, limit),
  ]);

  const all = sources.flatMap((s) => (s.status === "fulfilled" ? s.value : []));

  const seen = new Set<string>();
  const deduped: NewsItem[] = [];
  for (const item of all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())) {
    const key = normalizeUrl(item.url);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
  }

  return deduped.slice(0, limit);
}
