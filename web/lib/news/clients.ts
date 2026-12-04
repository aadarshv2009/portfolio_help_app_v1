import type { NewsItem } from "./types";

function toISO(value: string | number, unit: "seconds" | "string" = "string"): string {
  try {
    const d = unit === "seconds" ? new Date(Number(value) * 1000) : new Date(value);
    if (isNaN(d.getTime())) return new Date().toISOString();
    return d.toISOString();
  } catch {
    return new Date().toISOString();
  }
}

export async function fetchMarketauxNews(tickers: string[], limit: number): Promise<NewsItem[]> {
  const apiKey = process.env.MARKETAUX_API_KEY;
  if (!apiKey) return [];
  const symbolsParam = tickers.length > 0 ? `&symbols=${encodeURIComponent(tickers.join(","))}` : "";
  const res = await fetch(`https://api.marketaux.com/v1/news/all?api_token=${apiKey}&limit=${limit}${symbolsParam}`);
  if (!res.ok) throw new Error(`Marketaux request failed (${res.status})`);
  const data = await res.json();
  type Article = {
    uuid: string;
    title: string;
    description: string;
    url: string;
    published_at: string;
    source: string;
    entities?: { symbol: string }[];
  };
  return ((data.data ?? []) as Article[]).map((a) => ({
    id: a.uuid,
    headline: a.title,
    summary: a.description ?? "",
    source: a.source ?? "Marketaux",
    url: a.url,
    createdAt: toISO(a.published_at),
    symbols: a.entities?.map((e) => e.symbol) ?? tickers,
    provider: "marketaux",
  }));
}

export async function fetchFinnhubNews(tickers: string[], limit: number): Promise<NewsItem[]> {
  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) return [];

  type Article = { id: number; headline: string; summary: string; source: string; url: string; datetime: number; related?: string };

  if (tickers.length === 0) {
    const res = await fetch(`https://finnhub.io/api/v1/news?category=general&token=${apiKey}`);
    if (!res.ok) throw new Error(`Finnhub request failed (${res.status})`);
    const data = (await res.json()) as Article[];
    return data.slice(0, limit).map((a) => ({
      id: String(a.id),
      headline: a.headline,
      summary: a.summary ?? "",
      source: a.source ?? "Finnhub",
      url: a.url,
      createdAt: toISO(a.datetime, "seconds"),
      symbols: [],
      provider: "finnhub",
    }));
  }

  const to = new Date().toISOString().slice(0, 10);
  const from = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const perTicker = tickers.slice(0, 5); // bound fan-out: Finnhub's free tier has no multi-symbol endpoint
  const results = await Promise.all(
    perTicker.map(async (ticker) => {
      const res = await fetch(
        `https://finnhub.io/api/v1/company-news?symbol=${ticker}&from=${from}&to=${to}&token=${apiKey}`
      );
      if (!res.ok) return [];
      const data = (await res.json()) as Article[];
      return data.map((a) => ({
        id: String(a.id),
        headline: a.headline,
        summary: a.summary ?? "",
        source: a.source ?? "Finnhub",
        url: a.url,
        createdAt: toISO(a.datetime, "seconds"),
        symbols: a.related ? a.related.split(",").filter(Boolean) : [ticker],
        provider: "finnhub",
      }));
    })
  );
  return results.flat().slice(0, limit);
}

export async function fetchCurrentsNews(tickers: string[], limit: number): Promise<NewsItem[]> {
  const apiKey = process.env.CURRENTS_API_KEY;
  if (!apiKey) return [];

  type Article = { id: string; title: string; description: string; url: string; published: string; author?: string };

  const url =
    tickers.length > 0
      ? `https://api.currentsapi.services/v1/search?apiKey=${apiKey}&keywords=${encodeURIComponent(tickers.join(" OR "))}&language=en`
      : `https://api.currentsapi.services/v1/latest-news?apiKey=${apiKey}&language=en&category=business`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Currents API request failed (${res.status})`);
  const data = await res.json();
  type Response = { news?: Article[] };
  return ((data as Response).news ?? []).slice(0, limit).map((a) => ({
    id: a.id,
    headline: a.title,
    summary: a.description ?? "",
    source: new URL(a.url).hostname.replace(/^www\./, ""),
    url: a.url,
    createdAt: toISO(a.published),
    symbols: tickers,
    provider: "currents",
  }));
}

/** GDELT seendate looks like "20260930T184500Z" — not directly Date-parseable. */
function fromGdeltDate(seendate: string): string {
  const m = seendate.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (!m) return new Date().toISOString();
  const [, y, mo, d, h, mi, s] = m;
  return new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}Z`).toISOString();
}

/** Free, keyless GDELT DOC API — global news search, no API key required. */
export async function fetchGdeltNews(tickers: string[], limit: number): Promise<NewsItem[]> {
  const query = tickers.length > 1 ? `(${tickers.join(" OR ")})` : tickers.length === 1 ? tickers[0] : "stock market";
  const res = await fetch(
    `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(query)}&mode=artlist&maxrecords=${limit}&format=json`
  );
  if (!res.ok) throw new Error(`GDELT request failed (${res.status})`);
  const raw = await res.text();
  let data: { articles?: unknown };
  try {
    data = JSON.parse(raw);
  } catch {
    // GDELT returns HTTP 200 with a plain-text message when rate-limited (asks for >=5s
    // between requests) instead of an error status — surface that distinctly.
    throw new Error(`GDELT returned a non-JSON response (likely rate-limited): ${raw.slice(0, 120)}`);
  }
  type Article = { url: string; title: string; seendate: string; domain: string };
  return ((data.articles ?? []) as Article[]).map((a) => ({
    id: a.url,
    headline: a.title,
    summary: "",
    source: a.domain,
    url: a.url,
    createdAt: fromGdeltDate(a.seendate),
    symbols: tickers,
    provider: "gdelt",
  }));
}

/** A small, extensible list of public finance RSS feeds — no key required. Some publishers
 * block scraping from certain networks/IPs; a feed that fails just contributes nothing. */
const RSS_FEEDS = [
  "https://feeds.marketwatch.com/marketwatch/topstories/",
  "https://finance.yahoo.com/news/rssindex",
];

function extractTag(xml: string, tag: string): string | null {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  if (!match) return null;
  return match[1]
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/, "$1")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function parseRssItems(xml: string): { title: string; url: string; pubDate: string; description: string }[] {
  const items = xml.match(/<item[\s\S]*?<\/item>/gi) ?? [];
  return items
    .map((item) => ({
      title: extractTag(item, "title") ?? "",
      url: extractTag(item, "link") ?? "",
      pubDate: extractTag(item, "pubDate") ?? "",
      description: extractTag(item, "description") ?? "",
    }))
    .filter((i) => i.title && i.url);
}

export async function fetchRssNews(limit: number): Promise<NewsItem[]> {
  const results = await Promise.allSettled(
    RSS_FEEDS.map(async (feedUrl) => {
      const res = await fetch(feedUrl, { headers: { "User-Agent": "Mozilla/5.0 (compatible; PortfolioCoach/1.0)" } });
      if (!res.ok) throw new Error(`RSS fetch failed (${res.status}): ${feedUrl}`);
      const xml = await res.text();
      return parseRssItems(xml).map((item) => ({
        id: item.url,
        headline: item.title,
        summary: item.description,
        source: new URL(feedUrl).hostname.replace(/^www\./, ""),
        url: item.url,
        createdAt: toISO(item.pubDate || Date.now()),
        symbols: [],
        provider: "rss",
      }));
    })
  );
  return results
    .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .slice(0, limit);
}
