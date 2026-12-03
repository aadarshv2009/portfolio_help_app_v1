const ALPACA_DATA_URL = "https://data.alpaca.markets";
const ALPACA_TRADING_URL = "https://paper-api.alpaca.markets";

export type DailyPrice = { date: string; close: number };
export type Bar = { t: string; o: number; h: number; l: number; c: number; v: number };
export type Snapshot = {
  symbol: string;
  price: number | null;
  priceAsOf: string | null;
  open: number | null;
  high: number | null;
  low: number | null;
  prevClose: number | null;
  volume: number | null;
  changeAbs: number | null;
  changePct: number | null;
};
export type NewsItem = {
  id: number;
  headline: string;
  summary: string;
  source: string;
  url: string;
  createdAt: string;
  symbols: string[];
};
export type AssetHit = { symbol: string; name: string; exchange: string };

type CacheEntry = { data: unknown; expiresAt: number };
const cache = new Map<string, CacheEntry>();

function getCached<T>(key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  return entry.data as T;
}

function setCached(key: string, data: unknown, ttlMs: number) {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

function headers(): Record<string, string> {
  const keyId = process.env.ALPACA_API_KEY_ID;
  const secretKey = process.env.ALPACA_API_SECRET_KEY;
  if (!keyId || !secretKey) {
    throw new Error("Alpaca API credentials are not configured on the server.");
  }
  return { "APCA-API-KEY-ID": keyId, "APCA-API-SECRET-KEY": secretKey };
}

async function alpacaGet(baseUrl: string, path: string): Promise<unknown> {
  const res = await fetch(`${baseUrl}${path}`, { headers: headers() });
  if (!res.ok) {
    throw new Error(`Alpaca request failed (${res.status}): ${path}`);
  }
  return res.json();
}

function intersectDates(allSeries: DailyPrice[][]): string[] {
  if (allSeries.length === 0) return [];
  let common = new Set(allSeries[0].map((p) => p.date));
  for (const series of allSeries.slice(1)) {
    const dates = new Set(series.map((p) => p.date));
    common = new Set([...common].filter((d) => dates.has(d)));
  }
  return [...common].sort();
}

export type Timeframe = "1Min" | "5Min" | "15Min" | "1Hour" | "1Day";

export async function getBarsRaw(
  tickers: string[],
  start: Date,
  timeframe: Timeframe,
  end?: Date
): Promise<Record<string, Bar[]>> {
  const cacheKey = `bars:${tickers.slice().sort().join(",")}:${timeframe}:${start.toISOString()}:${end?.toISOString() ?? ""}`;
  const cached = getCached<Record<string, Bar[]>>(cacheKey);
  if (cached) return cached;

  const symbols = encodeURIComponent(tickers.join(","));
  const byTicker: Record<string, Bar[]> = Object.fromEntries(tickers.map((t) => [t, []]));

  let pageToken: string | null = null;
  do {
    const tokenParam = pageToken ? `&page_token=${encodeURIComponent(pageToken)}` : "";
    const endParam = end ? `&end=${end.toISOString()}` : "";
    const data = (await alpacaGet(
      ALPACA_DATA_URL,
      `/v2/stocks/bars?symbols=${symbols}&timeframe=${timeframe}&start=${start.toISOString()}${endParam}&adjustment=all&limit=10000${tokenParam}`
    )) as { bars: Record<string, Bar[]>; next_page_token: string | null };
    for (const [ticker, bars] of Object.entries(data.bars ?? {})) {
      byTicker[ticker]?.push(...bars);
    }
    pageToken = data.next_page_token;
  } while (pageToken);

  const ttl = timeframe === "1Day" ? 5 * 60_000 : 30_000;
  setCached(cacheKey, byTicker, ttl);
  return byTicker;
}

export async function getDailyCloses(tickers: string[], years: number): Promise<Record<string, DailyPrice[]>> {
  const start = new Date();
  start.setFullYear(start.getFullYear() - years);
  const raw = await getBarsRaw(tickers, start, "1Day");

  const byTicker: Record<string, DailyPrice[]> = {};
  for (const [ticker, bars] of Object.entries(raw)) {
    byTicker[ticker] = bars.map((b) => ({ date: b.t.slice(0, 10), close: b.c }));
  }
  const commonDates = intersectDates(Object.values(byTicker));
  const aligned: Record<string, DailyPrice[]> = {};
  for (const [ticker, series] of Object.entries(byTicker)) {
    const byDate = new Map(series.map((p) => [p.date, p.close]));
    aligned[ticker] = commonDates.map((date) => ({ date, close: byDate.get(date)! }));
  }
  return aligned;
}

/** Closing price on or just after the given date (handles weekends/holidays). */
export async function getCloseOnOrAfter(ticker: string, date: Date): Promise<{ price: number; date: string } | null> {
  const start = new Date(date);
  const end = new Date(date);
  end.setDate(end.getDate() + 7);
  const raw = await getBarsRaw([ticker], start, "1Day", end);
  const bars = raw[ticker] ?? [];
  if (bars.length === 0) return null;
  return { price: bars[0].c, date: bars[0].t.slice(0, 10) };
}

export async function getSnapshots(tickers: string[]): Promise<Record<string, Snapshot>> {
  if (tickers.length === 0) return {};
  const cacheKey = `snapshots:${tickers.slice().sort().join(",")}`;
  const cached = getCached<Record<string, Snapshot>>(cacheKey);
  if (cached) return cached;

  const symbols = encodeURIComponent(tickers.join(","));
  type RawSnap = {
    dailyBar?: { o: number; h: number; l: number; c: number; v: number; t: string };
    prevDailyBar?: { c: number };
    latestTrade?: { p: number; t: string };
  };
  const data = (await alpacaGet(ALPACA_DATA_URL, `/v2/stocks/snapshots?symbols=${symbols}`)) as Record<string, RawSnap>;

  const result: Record<string, Snapshot> = {};
  for (const ticker of tickers) {
    const snap = data[ticker];
    const price = snap?.latestTrade?.p ?? snap?.dailyBar?.c ?? null;
    const prevClose = snap?.prevDailyBar?.c ?? null;
    const changeAbs = price != null && prevClose != null ? price - prevClose : null;
    const changePct = price != null && prevClose != null && prevClose !== 0 ? (price - prevClose) / prevClose : null;
    result[ticker] = {
      symbol: ticker,
      price,
      priceAsOf: snap?.latestTrade?.t ?? null,
      open: snap?.dailyBar?.o ?? null,
      high: snap?.dailyBar?.h ?? null,
      low: snap?.dailyBar?.l ?? null,
      prevClose,
      volume: snap?.dailyBar?.v ?? null,
      changeAbs,
      changePct,
    };
  }

  setCached(cacheKey, result, 15_000);
  return result;
}

export async function getNews(tickers: string[], limit = 10): Promise<NewsItem[]> {
  const cacheKey = `news:${tickers.slice().sort().join(",")}:${limit}`;
  const cached = getCached<NewsItem[]>(cacheKey);
  if (cached) return cached;

  const symbolParam = tickers.length > 0 ? `&symbols=${encodeURIComponent(tickers.join(","))}` : "";
  const data = (await alpacaGet(ALPACA_DATA_URL, `/v1beta1/news?limit=${limit}${symbolParam}`)) as {
    news: {
      id: number;
      headline: string;
      summary: string;
      source: string;
      url: string;
      created_at: string;
      symbols: string[];
    }[];
  };

  const items = (data.news ?? []).map((n) => ({
    id: n.id,
    headline: n.headline,
    summary: n.summary,
    source: n.source,
    url: n.url,
    createdAt: n.created_at,
    symbols: n.symbols,
  }));
  setCached(cacheKey, items, 2 * 60_000);
  return items;
}

let assetUniverseCache: { data: AssetHit[]; expiresAt: number } | null = null;

async function getAssetUniverse(): Promise<AssetHit[]> {
  if (assetUniverseCache && Date.now() < assetUniverseCache.expiresAt) return assetUniverseCache.data;

  const data = (await alpacaGet(
    ALPACA_TRADING_URL,
    `/v2/assets?status=active&asset_class=us_equity`
  )) as { symbol: string; name: string; exchange: string; tradable: boolean }[];

  const assets = data
    .filter((a) => a.tradable && (a.exchange === "NASDAQ" || a.exchange === "NYSE" || a.exchange === "ARCA"))
    .map((a) => ({ symbol: a.symbol, name: a.name, exchange: a.exchange }));

  assetUniverseCache = { data: assets, expiresAt: Date.now() + 24 * 60 * 60_000 };
  return assets;
}

export async function searchAssets(query: string, limit = 8): Promise<AssetHit[]> {
  const q = query.trim().toUpperCase();
  if (!q) return [];
  const universe = await getAssetUniverse();

  const symbolMatches = universe.filter((a) => a.symbol.startsWith(q));
  const nameMatches = universe.filter(
    (a) => !a.symbol.startsWith(q) && a.name.toUpperCase().includes(q)
  );
  return [...symbolMatches, ...nameMatches].slice(0, limit);
}
