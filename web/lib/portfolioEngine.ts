const TRADING_DAYS = 252;
const SINGLE_POSITION_THRESHOLD = 0.25;
const SECTOR_THRESHOLD = 0.5;
const RISK_FREE_RATE = 0.04;

export type Holding = { ticker: string; amount: number };

export type PricePoint = { date: string; close: number };

export type Metrics = {
  annualizedReturn: number;
  annualizedVolatility: number;
  sharpeRatio: number;
  maxDrawdown: number;
  effectiveN: number;
  averagePairwiseCorrelation: number;
  correlationMatrix: { tickers: string[]; values: number[][] };
  cumulativeGrowth: PricePoint[];
  portfolioReturns: number[];
  dates: string[];
};

export function computeWeights(holdings: Holding[]): Record<string, number> {
  const total = holdings.reduce((sum, h) => sum + h.amount, 0);
  const weights: Record<string, number> = {};
  for (const h of holdings) weights[h.ticker] = h.amount / total;
  return weights;
}

function dailyReturns(prices: Record<string, number[]>, tickers: string[], length: number): number[][] {
  const returns: number[][] = tickers.map(() => []);
  for (let i = 1; i < length; i++) {
    tickers.forEach((t, idx) => {
      const prev = prices[t][i - 1];
      const curr = prices[t][i];
      returns[idx].push(prev === 0 ? 0 : (curr - prev) / prev);
    });
  }
  return returns;
}

function portfolioReturnSeries(returns: number[][], tickers: string[], weights: Record<string, number>): number[] {
  const n = returns[0]?.length ?? 0;
  const series: number[] = new Array(n).fill(0);
  tickers.forEach((t, idx) => {
    const w = weights[t];
    returns[idx].forEach((r, i) => {
      series[i] += r * w;
    });
  });
  return series;
}

function annualizedReturn(portReturns: number[]): number {
  const growth = portReturns.reduce((acc, r) => acc * (1 + r), 1);
  const nYears = portReturns.length / TRADING_DAYS;
  if (nYears <= 0) return 0;
  return Math.pow(growth, 1 / nYears) - 1;
}

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function stdDev(xs: number[]): number {
  const m = mean(xs);
  const variance = xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length;
  return Math.sqrt(variance);
}

function annualizedVolatility(portReturns: number[]): number {
  return stdDev(portReturns) * Math.sqrt(TRADING_DAYS);
}

function sharpeRatio(annRet: number, annVol: number): number {
  if (annVol === 0) return 0;
  return (annRet - RISK_FREE_RATE) / annVol;
}

function maxDrawdown(portReturns: number[]): number {
  let cum = 1;
  let peak = 1;
  let worst = 0;
  for (const r of portReturns) {
    cum *= 1 + r;
    peak = Math.max(peak, cum);
    worst = Math.min(worst, (cum - peak) / peak);
  }
  return worst;
}

function correlationMatrix(returns: number[][]): number[][] {
  const n = returns.length;
  const matrix: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) {
        matrix[i][j] = 1;
        continue;
      }
      const mi = mean(returns[i]);
      const mj = mean(returns[j]);
      let cov = 0;
      for (let k = 0; k < returns[i].length; k++) cov += (returns[i][k] - mi) * (returns[j][k] - mj);
      cov /= returns[i].length;
      const denom = stdDev(returns[i]) * stdDev(returns[j]);
      matrix[i][j] = denom === 0 ? 0 : cov / denom;
    }
  }
  return matrix;
}

function averagePairwiseCorrelation(matrix: number[][]): number {
  const n = matrix.length;
  if (n < 2) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) sum += matrix[i][j];
  const offDiagSum = sum - n;
  return offDiagSum / (n * (n - 1));
}

function herfindahlDiversification(weights: Record<string, number>): { hhi: number; effectiveN: number } {
  const hhi = Object.values(weights).reduce((a, w) => a + w * w, 0);
  return { hhi, effectiveN: hhi > 0 ? 1 / hhi : 0 };
}

export function concentrationFlags(
  weights: Record<string, number>,
  sectorMap: Record<string, string>
): string[] {
  const flags: string[] = [];
  const [largestTicker, largestWeight] = Object.entries(weights).reduce((best, curr) =>
    curr[1] > best[1] ? curr : best
  );
  if (largestWeight >= SINGLE_POSITION_THRESHOLD) {
    flags.push(
      `${largestTicker} makes up ${(largestWeight * 100).toFixed(0)}% of the portfolio — a large single-position concentration.`
    );
  }
  const sectorWeights: Record<string, number> = {};
  for (const [t, w] of Object.entries(weights)) {
    const sector = sectorMap[t] ?? "Unknown";
    sectorWeights[sector] = (sectorWeights[sector] ?? 0) + w;
  }
  for (const [sector, w] of Object.entries(sectorWeights)) {
    if (sector !== "Unknown" && w >= SECTOR_THRESHOLD) {
      flags.push(`The ${sector} sector represents ${(w * 100).toFixed(0)}% of the portfolio.`);
    }
  }
  return flags;
}

export function computeMetrics(
  priceSeries: Record<string, { date: string; close: number }[]>,
  weights: Record<string, number>
): Metrics {
  const tickers = Object.keys(weights);
  const length = priceSeries[tickers[0]].length;
  const dates = priceSeries[tickers[0]].map((p) => p.date);
  const prices: Record<string, number[]> = {};
  for (const t of tickers) prices[t] = priceSeries[t].map((p) => p.close);

  const returns = dailyReturns(prices, tickers, length);
  const portReturns = portfolioReturnSeries(returns, tickers, weights);
  const annRet = annualizedReturn(portReturns);
  const annVol = annualizedVolatility(portReturns);
  const sharpe = sharpeRatio(annRet, annVol);
  const mdd = maxDrawdown(portReturns);
  const corr = correlationMatrix(returns);
  const avgCorr = averagePairwiseCorrelation(corr);
  const { effectiveN } = herfindahlDiversification(weights);

  let cum = 1;
  const cumulativeGrowth: PricePoint[] = portReturns.map((r, i) => {
    cum *= 1 + r;
    return { date: dates[i + 1], close: cum };
  });

  return {
    annualizedReturn: annRet,
    annualizedVolatility: annVol,
    sharpeRatio: sharpe,
    maxDrawdown: mdd,
    effectiveN,
    averagePairwiseCorrelation: avgCorr,
    correlationMatrix: { tickers, values: corr },
    cumulativeGrowth,
    portfolioReturns: portReturns,
    dates: dates.slice(1),
  };
}

/**
 * Beta vs a benchmark (e.g. SPY): covariance(portfolio, benchmark) / variance(benchmark).
 * Both return series must be aligned to the same dates before calling this.
 */
export function computeBeta(portfolioReturns: number[], benchmarkReturns: number[]): number | null {
  const n = Math.min(portfolioReturns.length, benchmarkReturns.length);
  if (n < 2) return null;
  const p = portfolioReturns.slice(-n);
  const b = benchmarkReturns.slice(-n);
  const meanP = mean(p);
  const meanB = mean(b);
  let cov = 0;
  let varB = 0;
  for (let i = 0; i < n; i++) {
    cov += (p[i] - meanP) * (b[i] - meanB);
    varB += (b[i] - meanB) ** 2;
  }
  cov /= n;
  varB /= n;
  return varB === 0 ? null : cov / varB;
}

/**
 * Historical Value at Risk: the loss at the given confidence level, based on the
 * empirical distribution of past daily returns (no distributional assumptions).
 * Returns a positive dollar figure representing the potential 1-day loss.
 */
export function historicalVaR(portfolioReturns: number[], confidence: number, portfolioValue: number): number {
  if (portfolioReturns.length === 0) return 0;
  const sorted = [...portfolioReturns].sort((a, b) => a - b);
  const index = Math.max(0, Math.floor((1 - confidence) * sorted.length));
  const worstReturn = sorted[index];
  return Math.max(0, -worstReturn * portfolioValue);
}

export function alignReturnSeries(
  datesA: string[],
  returnsA: number[],
  datesB: string[],
  returnsB: number[]
): { a: number[]; b: number[] } {
  const mapB = new Map(datesB.map((d, i) => [d, returnsB[i]]));
  const a: number[] = [];
  const b: number[] = [];
  datesA.forEach((d, i) => {
    const bv = mapB.get(d);
    if (bv !== undefined) {
      a.push(returnsA[i]);
      b.push(bv);
    }
  });
  return { a, b };
}

export function unrealizedGain(
  currentValue: number,
  costBasis: number | null
): { gainAbs: number; gainPct: number } | null {
  if (costBasis == null || costBasis <= 0) return null;
  const gainAbs = currentValue - costBasis;
  return { gainAbs, gainPct: gainAbs / costBasis };
}

export function volatilityLabel(annVol: number): string {
  if (annVol < 0.15) return "Relatively stable price movements";
  if (annVol < 0.25) return "Moderate price swings";
  return "Large, sometimes dramatic price swings";
}

export function sharpeLabel(sharpe: number): string {
  if (sharpe < 0) return "Historically lost money relative to a risk-free return";
  if (sharpe < 0.5) return "Low reward for the risk taken";
  if (sharpe < 1.0) return "Reasonable reward for the risk taken";
  return "Strong historical reward relative to risk taken";
}

export function drawdownLabel(mdd: number): string {
  const abs = Math.abs(mdd);
  if (abs < 0.1) return "Mild historical declines";
  if (abs < 0.25) return "Moderate historical declines";
  return "Severe historical declines";
}

export function diversificationLabel(effectiveN: number, avgCorr: number): string {
  if (effectiveN < 2) return "Low — a small number of positions drive most of the portfolio.";
  if (avgCorr >= 0.7)
    return `Moderate on paper (effective ${effectiveN.toFixed(1)} positions) but holdings are highly correlated and may move together.`;
  if (effectiveN < 4) return "Moderate — some concentration remains across positions.";
  return "Relatively high — value is spread across several, less-correlated positions.";
}

export function projectFutureGrowth(
  currentValue: number,
  monthlyContribution: number,
  annualReturn: number,
  years: number
): { year: number; value: number }[] {
  const monthlyRate = Math.pow(1 + annualReturn, 1 / 12) - 1;
  const points: { year: number; value: number }[] = [{ year: 0, value: currentValue }];
  let value = currentValue;
  for (let month = 1; month <= years * 12; month++) {
    value = value * (1 + monthlyRate) + monthlyContribution;
    if (month % 12 === 0) points.push({ year: month / 12, value });
  }
  return points;
}
