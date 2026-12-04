import { getNews as getAlpacaNews } from "@/lib/alpaca";
import { fetchMarketauxNews, fetchFinnhubNews, fetchCurrentsNews, fetchGdeltNews, fetchRssNews } from "../clients";
import type { NewsItem } from "../types";
import { articleId } from "../hash";
import { reliabilityScore } from "../reliability";
import { triageArticle, deepAnalyzeArticle } from "../classify";
import {
  articleExists,
  insertArticle,
  updateClassification,
  getUnclassifiedArticles,
  getStaleArticles,
  getPortfolioContext,
  deleteExpiredArchived,
  recordEngineRun,
  type EngineRunStats,
  type ArticleRow,
} from "../repo";
import { isCoolingDown, markCalled, withRetry } from "./rateLimit";
import { mapWithConcurrency } from "./concurrency";

const FETCH_LIMIT = 15;
const CLASSIFY_BATCH_LIMIT = 20;
const REEVAL_BATCH_LIMIT = 20;
const CLASSIFY_CONCURRENCY = 6;
const PRIORITY_THRESHOLD = 70;
const DEEP_ANALYSIS_RELEVANCE_THRESHOLD = 60;
const DEEP_ANALYSIS_SIGNIFICANCE_THRESHOLD = 70;
const ARCHIVE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PROVIDER_COOLDOWN_MS = 90_000;

function priorityScoreOf(relevance: number, significance: number, urgency: number, reliability: number): number {
  return Math.round(0.4 * relevance + 0.3 * significance + 0.2 * urgency + 0.1 * reliability);
}

function needsDeepAnalysis(relevance: number, significance: number): boolean {
  return relevance >= DEEP_ANALYSIS_RELEVANCE_THRESHOLD || significance >= DEEP_ANALYSIS_SIGNIFICANCE_THRESHOLD;
}

type FetchedBatch = { providerId: string; items: NewsItem[]; error: string | null };

async function fetchAllSources(tickers: string[]): Promise<FetchedBatch[]> {
  const jobs: { providerId: string; run: () => Promise<NewsItem[]> }[] = [
    {
      providerId: "alpaca",
      run: () => getAlpacaNews(tickers, FETCH_LIMIT).then((items) => items.map((a) => ({ ...a, id: String(a.id), provider: "alpaca" }))),
    },
    { providerId: "marketaux", run: () => fetchMarketauxNews(tickers, FETCH_LIMIT) },
    { providerId: "finnhub", run: () => fetchFinnhubNews(tickers, FETCH_LIMIT) },
    { providerId: "currents", run: () => fetchCurrentsNews(tickers, FETCH_LIMIT) },
    { providerId: "gdelt", run: () => fetchGdeltNews(tickers, FETCH_LIMIT) },
    { providerId: "rss", run: () => fetchRssNews(FETCH_LIMIT) },
  ];

  return Promise.all(
    jobs.map(async ({ providerId, run }): Promise<FetchedBatch> => {
      if (isCoolingDown(providerId, PROVIDER_COOLDOWN_MS)) {
        return { providerId, items: [], error: null };
      }
      try {
        const items = await withRetry(run);
        markCalled(providerId);
        return { providerId, items, error: null };
      } catch (e) {
        markCalled(providerId);
        return { providerId, items: [], error: `${providerId}: ${e instanceof Error ? e.message : String(e)}` };
      }
    })
  );
}

async function classifyAndStore(
  article: Pick<ArticleRow, "id" | "headline" | "summary" | "url" | "source">,
  tickers: string[],
  sectors: Record<string, string>,
  snapshotHash: string
): Promise<{ classified: boolean; deepAnalysis: boolean; deepAnalysisError: string | null }> {
  const startedAt = Date.now();
  const triage = await triageArticle(article.headline, article.summary, tickers, sectors);
  if (!triage) return { classified: false, deepAnalysis: false, deepAnalysisError: null };

  let final = triage;
  let deepAnalysisDone = false;
  let deepAnalysisError: string | null = null;
  if (needsDeepAnalysis(triage.portfolioRelevance, triage.marketSignificance)) {
    const deep = await deepAnalyzeArticle(article.headline, article.summary, tickers, sectors, triage);
    if (deep) {
      final = deep;
      deepAnalysisDone = true;
    } else {
      deepAnalysisError = `deep analysis failed for "${article.headline.slice(0, 60)}" — kept triage-only scores`;
    }
  }

  const reliability = reliabilityScore(article.url, article.source);
  const priorityScore = priorityScoreOf(final.portfolioRelevance, final.marketSignificance, final.urgency, reliability);

  updateClassification(article.id, {
    portfolioRelevance: final.portfolioRelevance,
    marketSignificance: final.marketSignificance,
    urgency: final.urgency,
    reliability,
    priorityScore,
    affectedHoldings: final.affectedHoldings,
    explanation: final.explanation,
    deepAnalysisDone,
    status: priorityScore >= PRIORITY_THRESHOLD ? "priority" : "archived",
    processingLatencyMs: Date.now() - startedAt,
    portfolioSnapshotHash: snapshotHash,
  });

  return { classified: true, deepAnalysis: deepAnalysisDone, deepAnalysisError };
}

let tickRunning = false;

export async function runIngestTick(): Promise<EngineRunStats & { durationMs: number }> {
  if (tickRunning) {
    return { fetchedCount: 0, newCount: 0, classifiedCount: 0, deepAnalysisCount: 0, deletedCount: 0, errors: ["skipped — a tick is already running"], durationMs: 0 };
  }
  tickRunning = true;
  try {
    return await runIngestTickInner();
  } finally {
    tickRunning = false;
  }
}

async function runIngestTickInner(): Promise<EngineRunStats & { durationMs: number }> {
  const startedAt = new Date().toISOString();
  const startMs = Date.now();
  const errors: string[] = [];

  const context = getPortfolioContext();
  const tickers = context?.tickers ?? [];
  const sectors = context?.sectors ?? {};
  const snapshotHash = context?.snapshotHash ?? "no-portfolio";

  const batches = await fetchAllSources(tickers);
  let fetchedCount = 0;
  let newCount = 0;

  for (const batch of batches) {
    if (batch.error) errors.push(batch.error);
    fetchedCount += batch.items.length;
    for (const item of batch.items) {
      const id = articleId(item.url);
      if (articleExists(id)) continue;
      insertArticle({
        id,
        headline: item.headline,
        summary: item.summary,
        url: item.url,
        source: item.source,
        provider: item.provider,
        symbols: item.symbols,
        publishedAt: item.createdAt,
        ingestedAt: new Date().toISOString(),
      });
      newCount++;
    }
  }

  let classifiedCount = 0;
  let deepAnalysisCount = 0;

  async function classifyOne(article: ArticleRow, label: string) {
    try {
      const result = await classifyAndStore(article, tickers, sectors, snapshotHash);
      if (result.classified) classifiedCount++;
      if (result.deepAnalysis) deepAnalysisCount++;
      if (result.deepAnalysisError) errors.push(result.deepAnalysisError);
    } catch (e) {
      errors.push(`${label} ${article.id}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  const unclassified = getUnclassifiedArticles(CLASSIFY_BATCH_LIMIT);
  await mapWithConcurrency(unclassified, CLASSIFY_CONCURRENCY, (a) => classifyOne(a, "classify"));

  if (context) {
    const stale = getStaleArticles(snapshotHash, REEVAL_BATCH_LIMIT);
    await mapWithConcurrency(stale, CLASSIFY_CONCURRENCY, (a) => classifyOne(a, "reevaluate"));
  }

  const cutoff = new Date(Date.now() - ARCHIVE_TTL_MS).toISOString();
  const deletedCount = deleteExpiredArchived(cutoff);

  const finishedAt = new Date().toISOString();
  const stats: EngineRunStats = { fetchedCount, newCount, classifiedCount, deepAnalysisCount, deletedCount, errors };
  recordEngineRun(startedAt, finishedAt, stats);

  return { ...stats, durationMs: Date.now() - startMs };
}
