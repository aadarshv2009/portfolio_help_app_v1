import YahooFinance from "yahoo-finance2";

const yf = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

export type Fundamentals = {
  longName: string | null;
  sector: string | null;
  industry: string | null;
  description: string | null;
  website: string | null;
  logoUrl: string | null;
  marketCap: number | null;
  trailingPE: number | null;
  beta: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  dividendYield: number | null;
};

const EMPTY: Fundamentals = {
  longName: null,
  sector: null,
  industry: null,
  description: null,
  website: null,
  logoUrl: null,
  marketCap: null,
  trailingPE: null,
  beta: null,
  fiftyTwoWeekHigh: null,
  fiftyTwoWeekLow: null,
  dividendYield: null,
};

function domainFromUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export async function fetchFundamentals(ticker: string): Promise<Fundamentals> {
  try {
    const q = await yf.quoteSummary(ticker, {
      modules: ["assetProfile", "summaryDetail", "defaultKeyStatistics", "price"],
    });
    const domain = domainFromUrl(q.assetProfile?.website);
    return {
      longName: q.price?.longName ?? q.price?.shortName ?? null,
      sector: q.assetProfile?.sector ?? null,
      industry: q.assetProfile?.industry ?? null,
      description: q.assetProfile?.longBusinessSummary ?? null,
      website: q.assetProfile?.website ?? null,
      logoUrl: domain ? `https://logo.clearbit.com/${domain}` : null,
      marketCap: q.summaryDetail?.marketCap ?? null,
      trailingPE: q.summaryDetail?.trailingPE ?? null,
      beta: q.defaultKeyStatistics?.beta ?? null,
      fiftyTwoWeekHigh: q.summaryDetail?.fiftyTwoWeekHigh ?? null,
      fiftyTwoWeekLow: q.summaryDetail?.fiftyTwoWeekLow ?? null,
      dividendYield: q.summaryDetail?.dividendYield ?? null,
    };
  } catch {
    return EMPTY;
  }
}

export async function fetchSectorMap(tickers: string[]): Promise<Record<string, string>> {
  const entries = await Promise.all(
    tickers.map(async (ticker) => {
      try {
        const q = await yf.quoteSummary(ticker, { modules: ["assetProfile"] });
        return [ticker, q.assetProfile?.sector ?? "Unknown"] as const;
      } catch {
        return [ticker, "Unknown"] as const;
      }
    })
  );
  return Object.fromEntries(entries);
}
