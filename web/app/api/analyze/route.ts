import { NextRequest, NextResponse } from "next/server";
import { getDailyCloses, getCloseOnOrAfter, getSnapshots, type Snapshot } from "@/lib/alpaca";
import { fetchSectorMap } from "@/lib/fundamentals";
import {
  computeWeights,
  computeMetrics,
  concentrationFlags,
  projectFutureGrowth,
  computeBeta,
  historicalVaR,
  alignReturnSeries,
  unrealizedGain,
} from "@/lib/portfolioEngine";

const BENCHMARK_SYMBOL = "SPY";

export type AnalyzeHolding = {
  ticker: string;
  amount: number;
  shares?: number;
  purchaseDate?: string;
};

export type AnalyzeRequest = {
  holdings: AnalyzeHolding[];
  monthlyContribution?: number;
};

export async function POST(req: NextRequest) {
  let body: AnalyzeRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const holdings = (body.holdings ?? [])
    .map((h) => ({
      ticker: String(h.ticker ?? "").trim().toUpperCase(),
      amount: Number(h.amount),
      shares: h.shares != null && Number(h.shares) > 0 ? Number(h.shares) : undefined,
      purchaseDate: h.purchaseDate || undefined,
    }))
    .filter((h) => h.ticker && h.amount > 0);

  if (holdings.length === 0) {
    return NextResponse.json({ error: "Add at least one ticker with an amount greater than 0." }, { status: 400 });
  }

  const tickers = holdings.map((h) => h.ticker);

  const earliestPurchase = holdings.reduce<Date | null>((earliest, h) => {
    if (!h.purchaseDate) return earliest;
    const d = new Date(h.purchaseDate);
    return !earliest || d < earliest ? d : earliest;
  }, null);
  const yearsNeeded = earliestPurchase
    ? Math.max(2, Math.ceil((Date.now() - earliestPurchase.getTime()) / (365 * 24 * 60 * 60 * 1000)) + 1)
    : 2;

  let priceSeries;
  let benchmarkSeries;
  try {
    [priceSeries, benchmarkSeries] = await Promise.all([
      getDailyCloses(tickers, yearsNeeded),
      getDailyCloses([BENCHMARK_SYMBOL], yearsNeeded),
    ]);
  } catch {
    return NextResponse.json(
      { error: "Couldn't fetch market data. Double-check your ticker symbols and try again." },
      { status: 502 }
    );
  }

  const missing = tickers.filter((t) => !priceSeries[t] || priceSeries[t].length < 30);
  if (missing.length > 0) {
    return NextResponse.json(
      { error: `Couldn't find price data for: ${missing.join(", ")}. Check the ticker symbols and try again.` },
      { status: 400 }
    );
  }

  const weights = computeWeights(holdings);
  const metrics = computeMetrics(priceSeries, weights);
  const sectorMap = await fetchSectorMap(tickers).catch(() => ({}));
  const liveSnapshots = await getSnapshots(tickers).catch(() => ({}) as Record<string, Snapshot>);
  const flags = concentrationFlags(weights, sectorMap);

  const totalValue = holdings.reduce((sum, h) => sum + h.amount, 0);

  // Beta + VaR vs SPY
  const benchmarkClose = benchmarkSeries[BENCHMARK_SYMBOL] ?? [];
  const benchmarkDates = benchmarkClose.slice(1).map((p) => p.date);
  const benchmarkReturns: number[] = [];
  for (let i = 1; i < benchmarkClose.length; i++) {
    const prev = benchmarkClose[i - 1].close;
    benchmarkReturns.push(prev === 0 ? 0 : (benchmarkClose[i].close - prev) / prev);
  }
  const aligned = alignReturnSeries(metrics.dates, metrics.portfolioReturns, benchmarkDates, benchmarkReturns);
  const beta = computeBeta(aligned.a, aligned.b);
  const var95 = historicalVaR(metrics.portfolioReturns, 0.95, totalValue);
  const var99 = historicalVaR(metrics.portfolioReturns, 0.99, totalValue);

  let benchCum = 1;
  const benchmarkGrowth = benchmarkClose.slice(1).map((p, i) => {
    benchCum *= 1 + benchmarkReturns[i];
    return { date: p.date, close: benchCum };
  });

  // Cost basis + unrealized gain per holding (only where shares + purchaseDate given)
  const holdingDetails = await Promise.all(
    holdings.map(async (h) => {
      if (!h.shares || !h.purchaseDate) {
        return { ...h, costBasis: null, currentValue: h.amount, gain: null };
      }
      try {
        const close = await getCloseOnOrAfter(h.ticker, new Date(h.purchaseDate));
        if (!close) return { ...h, costBasis: null, currentValue: h.amount, gain: null };
        const costBasis = close.price * h.shares;
        const currentPrice = liveSnapshots[h.ticker]?.price ?? null;
        const currentValue = currentPrice != null ? currentPrice * h.shares : h.amount;
        const gain = unrealizedGain(currentValue, costBasis);
        return { ...h, costBasis, costBasisDate: close.date, currentValue, gain };
      } catch {
        return { ...h, costBasis: null, currentValue: h.amount, gain: null };
      }
    })
  );

  const monthlyContribution = Number(body.monthlyContribution) || 0;
  const projection =
    monthlyContribution > 0
      ? projectFutureGrowth(totalValue, monthlyContribution, metrics.annualizedReturn, 20)
      : null;

  return NextResponse.json({
    holdings: holdingDetails,
    weights,
    metrics,
    sectorMap,
    liveQuotes: Object.fromEntries(
      Object.entries(liveSnapshots).map(([t, s]) => [t, { price: s.price, asOf: s.priceAsOf }])
    ),
    flags,
    totalValue,
    monthlyContribution,
    projection,
    risk: { beta, var95, var99, benchmark: BENCHMARK_SYMBOL },
    benchmarkGrowth,
  });
}
