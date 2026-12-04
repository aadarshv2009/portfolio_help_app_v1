import { getDb } from "./db";
import { portfolioSnapshotHash } from "./hash";

export type AffectedHolding = { ticker: string; relationship: "direct" | "indirect"; confidence: "high" | "medium" | "low" };

export type ArticleRow = {
  id: string;
  headline: string;
  summary: string;
  url: string;
  source: string;
  provider: string;
  symbols: string[];
  publishedAt: string;
  ingestedAt: string;
  classifiedAt: string | null;
  processingLatencyMs: number | null;
  portfolioRelevance: number | null;
  marketSignificance: number | null;
  urgency: number | null;
  reliability: number | null;
  priorityScore: number | null;
  affectedHoldings: AffectedHolding[];
  explanation: string | null;
  deepAnalysisDone: boolean;
  status: "priority" | "archived";
  portfolioSnapshotHash: string | null;
};

type RawRow = {
  id: string;
  headline: string;
  summary: string;
  url: string;
  source: string;
  provider: string;
  symbols_json: string;
  published_at: string;
  ingested_at: string;
  classified_at: string | null;
  processing_latency_ms: number | null;
  portfolio_relevance: number | null;
  market_significance: number | null;
  urgency: number | null;
  reliability: number | null;
  priority_score: number | null;
  affected_holdings_json: string | null;
  explanation: string | null;
  deep_analysis_done: number;
  status: string;
  portfolio_snapshot_hash: string | null;
};

function fromRaw(r: RawRow): ArticleRow {
  return {
    id: r.id,
    headline: r.headline,
    summary: r.summary,
    url: r.url,
    source: r.source,
    provider: r.provider,
    symbols: JSON.parse(r.symbols_json),
    publishedAt: r.published_at,
    ingestedAt: r.ingested_at,
    classifiedAt: r.classified_at,
    processingLatencyMs: r.processing_latency_ms,
    portfolioRelevance: r.portfolio_relevance,
    marketSignificance: r.market_significance,
    urgency: r.urgency,
    reliability: r.reliability,
    priorityScore: r.priority_score,
    affectedHoldings: r.affected_holdings_json ? JSON.parse(r.affected_holdings_json) : [],
    explanation: r.explanation,
    deepAnalysisDone: Boolean(r.deep_analysis_done),
    status: r.status as "priority" | "archived",
    portfolioSnapshotHash: r.portfolio_snapshot_hash,
  };
}

export function articleExists(id: string): boolean {
  const row = getDb().prepare("SELECT 1 FROM articles WHERE id = ?").get(id);
  return row != null;
}

export function insertArticle(article: {
  id: string;
  headline: string;
  summary: string;
  url: string;
  source: string;
  provider: string;
  symbols: string[];
  publishedAt: string;
  ingestedAt: string;
}): void {
  getDb()
    .prepare(
      `INSERT OR IGNORE INTO articles (id, headline, summary, url, source, provider, symbols_json, published_at, ingested_at, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'archived')`
    )
    .run(
      article.id,
      article.headline,
      article.summary,
      article.url,
      article.source,
      article.provider,
      JSON.stringify(article.symbols),
      article.publishedAt,
      article.ingestedAt
    );
}

export function updateClassification(
  id: string,
  update: {
    portfolioRelevance: number;
    marketSignificance: number;
    urgency: number;
    reliability: number;
    priorityScore: number;
    affectedHoldings: AffectedHolding[];
    explanation: string;
    deepAnalysisDone: boolean;
    status: "priority" | "archived";
    processingLatencyMs: number;
    portfolioSnapshotHash: string;
  }
): void {
  getDb()
    .prepare(
      `UPDATE articles SET
        portfolio_relevance = ?, market_significance = ?, urgency = ?, reliability = ?,
        priority_score = ?, affected_holdings_json = ?, explanation = ?, deep_analysis_done = ?,
        status = ?, classified_at = ?, processing_latency_ms = ?, portfolio_snapshot_hash = ?
       WHERE id = ?`
    )
    .run(
      update.portfolioRelevance,
      update.marketSignificance,
      update.urgency,
      update.reliability,
      update.priorityScore,
      JSON.stringify(update.affectedHoldings),
      update.explanation,
      update.deepAnalysisDone ? 1 : 0,
      update.status,
      new Date().toISOString(),
      update.processingLatencyMs,
      update.portfolioSnapshotHash,
      id
    );
}

export function getUnclassifiedArticles(limit: number): ArticleRow[] {
  const rows = getDb()
    .prepare("SELECT * FROM articles WHERE classified_at IS NULL ORDER BY ingested_at DESC LIMIT ?")
    .all(limit) as unknown as RawRow[];
  return rows.map(fromRaw);
}

export function getStaleArticles(currentHash: string, limit: number): ArticleRow[] {
  const rows = getDb()
    .prepare(
      "SELECT * FROM articles WHERE classified_at IS NOT NULL AND (portfolio_snapshot_hash IS NULL OR portfolio_snapshot_hash != ?) ORDER BY ingested_at DESC LIMIT ?"
    )
    .all(currentHash, limit) as unknown as RawRow[];
  return rows.map(fromRaw);
}

export function getPriorityArticles(limit: number): ArticleRow[] {
  const rows = getDb()
    .prepare("SELECT * FROM articles WHERE status = 'priority' ORDER BY priority_score DESC, ingested_at DESC LIMIT ?")
    .all(limit) as unknown as RawRow[];
  return rows.map(fromRaw);
}

export function searchArchive(opts: { q?: string; symbol?: string; limit: number; offset: number }): { items: ArticleRow[]; total: number } {
  const clauses: string[] = ["status = 'archived'"];
  const params: (string | number)[] = [];
  if (opts.q) {
    clauses.push("(headline LIKE ? OR summary LIKE ?)");
    params.push(`%${opts.q}%`, `%${opts.q}%`);
  }
  if (opts.symbol) {
    clauses.push("symbols_json LIKE ?");
    params.push(`%"${opts.symbol.toUpperCase()}"%`);
  }
  const where = clauses.join(" AND ");

  const total = (getDb().prepare(`SELECT COUNT(*) as c FROM articles WHERE ${where}`).get(...params) as { c: number }).c;
  const rows = getDb()
    .prepare(`SELECT * FROM articles WHERE ${where} ORDER BY ingested_at DESC LIMIT ? OFFSET ?`)
    .all(...params, opts.limit, opts.offset) as unknown as RawRow[];
  return { items: rows.map(fromRaw), total };
}

export function deleteExpiredArchived(cutoffIso: string): number {
  const result = getDb().prepare("DELETE FROM articles WHERE status = 'archived' AND ingested_at < ?").run(cutoffIso);
  return Number(result.changes);
}

export type PortfolioContext = { tickers: string[]; sectors: Record<string, string>; snapshotHash: string; updatedAt: string };

export function setPortfolioContext(tickers: string[], sectors: Record<string, string>): PortfolioContext {
  const snapshotHash = portfolioSnapshotHash(tickers, sectors);
  const updatedAt = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO portfolio_context (id, tickers_json, sectors_json, snapshot_hash, updated_at) VALUES (1, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET tickers_json = excluded.tickers_json, sectors_json = excluded.sectors_json,
         snapshot_hash = excluded.snapshot_hash, updated_at = excluded.updated_at`
    )
    .run(JSON.stringify(tickers), JSON.stringify(sectors), snapshotHash, updatedAt);
  return { tickers, sectors, snapshotHash, updatedAt };
}

export function getPortfolioContext(): PortfolioContext | null {
  const row = getDb().prepare("SELECT * FROM portfolio_context WHERE id = 1").get() as
    | { tickers_json: string; sectors_json: string; snapshot_hash: string; updated_at: string }
    | undefined;
  if (!row) return null;
  return {
    tickers: JSON.parse(row.tickers_json),
    sectors: JSON.parse(row.sectors_json),
    snapshotHash: row.snapshot_hash,
    updatedAt: row.updated_at,
  };
}

export type EngineRunStats = {
  fetchedCount: number;
  newCount: number;
  classifiedCount: number;
  deepAnalysisCount: number;
  deletedCount: number;
  errors: string[];
};

export function recordEngineRun(startedAt: string, finishedAt: string, stats: EngineRunStats): void {
  getDb()
    .prepare(
      `INSERT INTO engine_runs (started_at, finished_at, fetched_count, new_count, classified_count, deep_analysis_count, deleted_count, errors_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      startedAt,
      finishedAt,
      stats.fetchedCount,
      stats.newCount,
      stats.classifiedCount,
      stats.deepAnalysisCount,
      stats.deletedCount,
      JSON.stringify(stats.errors)
    );
}

export type EngineRun = {
  id: number;
  startedAt: string;
  finishedAt: string | null;
  fetchedCount: number;
  newCount: number;
  classifiedCount: number;
  deepAnalysisCount: number;
  deletedCount: number;
  errors: string[];
};

export function getLatestEngineRuns(limit: number): EngineRun[] {
  const rows = getDb().prepare("SELECT * FROM engine_runs ORDER BY id DESC LIMIT ?").all(limit) as unknown as {
    id: number;
    started_at: string;
    finished_at: string | null;
    fetched_count: number;
    new_count: number;
    classified_count: number;
    deep_analysis_count: number;
    deleted_count: number;
    errors_json: string | null;
  }[];
  return rows.map((r) => ({
    id: r.id,
    startedAt: r.started_at,
    finishedAt: r.finished_at,
    fetchedCount: r.fetched_count,
    newCount: r.new_count,
    classifiedCount: r.classified_count,
    deepAnalysisCount: r.deep_analysis_count,
    deletedCount: r.deleted_count,
    errors: r.errors_json ? JSON.parse(r.errors_json) : [],
  }));
}
