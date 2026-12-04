import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "news_engine.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  headline TEXT NOT NULL,
  summary TEXT NOT NULL,
  url TEXT NOT NULL,
  source TEXT NOT NULL,
  provider TEXT NOT NULL,
  symbols_json TEXT NOT NULL,
  published_at TEXT NOT NULL,
  ingested_at TEXT NOT NULL,
  classified_at TEXT,
  processing_latency_ms INTEGER,
  portfolio_relevance INTEGER,
  market_significance INTEGER,
  urgency INTEGER,
  reliability INTEGER,
  priority_score INTEGER,
  affected_holdings_json TEXT,
  explanation TEXT,
  deep_analysis_done INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'archived',
  portfolio_snapshot_hash TEXT
);
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status);
CREATE INDEX IF NOT EXISTS idx_articles_ingested_at ON articles(ingested_at);
CREATE INDEX IF NOT EXISTS idx_articles_priority_score ON articles(priority_score);

CREATE TABLE IF NOT EXISTS portfolio_context (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  tickers_json TEXT NOT NULL,
  sectors_json TEXT NOT NULL,
  snapshot_hash TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS engine_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  fetched_count INTEGER NOT NULL DEFAULT 0,
  new_count INTEGER NOT NULL DEFAULT 0,
  classified_count INTEGER NOT NULL DEFAULT 0,
  deep_analysis_count INTEGER NOT NULL DEFAULT 0,
  deleted_count INTEGER NOT NULL DEFAULT 0,
  errors_json TEXT
);
`;

declare global {
  var __newsDb: DatabaseSync | undefined;
}

export function getDb(): DatabaseSync {
  if (globalThis.__newsDb) return globalThis.__newsDb;

  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(SCHEMA);
  globalThis.__newsDb = db;
  return db;
}
