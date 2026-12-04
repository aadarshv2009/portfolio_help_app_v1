"use client";

import { useEffect, useState } from "react";
import Panel from "../../components/shell/Panel";
import { useThemePreference, clearAllLocalData } from "@/lib/clientStore";
import { TrashIcon } from "../../components/shell/icons";

type AIProviderStatus = { id: string; label: string; configured: boolean; model: string | null };
type NewsProviderStatus = { id: string; label: string; configured: boolean };
type EngineRun = {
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
type EngineStatus = {
  runs: EngineRun[];
  portfolioContext: { tickers: string[]; updatedAt: string } | null;
};

export default function SettingsPage() {
  const { theme, setTheme } = useThemePreference();
  const [status, setStatus] = useState<{ configured: boolean; keyIdSuffix: string | null } | null>(null);
  const [aiProviders, setAiProviders] = useState<AIProviderStatus[] | null>(null);
  const [newsProviders, setNewsProviders] = useState<NewsProviderStatus[] | null>(null);
  const [engineStatus, setEngineStatus] = useState<EngineStatus | null>(null);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null));
    fetch("/api/ai/status")
      .then((r) => r.json())
      .then((d) => setAiProviders(d.providers ?? []))
      .catch(() => setAiProviders(null));
    fetch("/api/news/status")
      .then((r) => r.json())
      .then((d) => setNewsProviders(d.providers ?? []))
      .catch(() => setNewsProviders(null));
    fetch("/api/news/engine/status")
      .then((r) => r.json())
      .then(setEngineStatus)
      .catch(() => setEngineStatus(null));
  }, []);

  const lastRun = engineStatus?.runs[0];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-lg font-semibold">Settings</h1>

      <Panel title="Appearance">
        <div className="flex gap-2">
          {(["dark", "light"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className="rounded-md px-3 py-1.5 text-sm font-medium capitalize"
              style={{
                background: theme === t ? "var(--accent-wash)" : "var(--bg-surface-raised)",
                color: theme === t ? "var(--accent)" : "var(--text-secondary)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="Market data connection">
        {status == null ? (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Checking…
          </p>
        ) : status.configured ? (
          <p className="text-sm">
            <span style={{ color: "var(--gain)" }}>● Connected</span> — Alpaca key ID ending in{" "}
            <span className="num">…{status.keyIdSuffix}</span>
          </p>
        ) : (
          <p className="text-sm" style={{ color: "var(--loss)" }}>
            Not configured — set ALPACA_API_KEY_ID and ALPACA_API_SECRET_KEY on the server.
          </p>
        )}
      </Panel>

      <Panel title="AI engines">
        <p className="mb-3 text-sm" style={{ color: "var(--text-secondary)" }}>
          Not used by any feature yet — this is just the connection status as you add keys. When something in the
          app needs an AI answer, it will consult every engine configured below in parallel and synthesize the best
          response from them.
        </p>
        {aiProviders == null ? (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Checking…
          </p>
        ) : (
          <div className="space-y-2">
            {aiProviders.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <span>{p.label}</span>
                {p.configured ? (
                  <span style={{ color: "var(--gain)" }}>
                    ● Connected <span className="num" style={{ color: "var(--text-muted)" }}>({p.model})</span>
                  </span>
                ) : (
                  <span style={{ color: "var(--text-muted)" }}>Not configured</span>
                )}
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="News sources">
        <p className="mb-3 text-sm" style={{ color: "var(--text-secondary)" }}>
          Every configured source below is merged into one feed (deduped by article URL, most recent first) on the
          News page and anywhere else the app shows news.
        </p>
        {newsProviders == null ? (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Checking…
          </p>
        ) : (
          <div className="space-y-2">
            {newsProviders.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <span>{p.label}</span>
                {p.configured ? (
                  <span style={{ color: "var(--gain)" }}>● Connected</span>
                ) : (
                  <span style={{ color: "var(--text-muted)" }}>Not configured</span>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 pt-3 text-sm" style={{ borderTop: "1px solid var(--border-hairline)" }}>
          <div className="mb-2 text-xs font-medium" style={{ color: "var(--text-muted)" }}>
            Background engine
          </div>
          {lastRun ? (
            <div className="space-y-1 text-xs" style={{ color: "var(--text-secondary)" }}>
              <div>
                Last run: {new Date(lastRun.startedAt).toLocaleString()}
                {lastRun.finishedAt &&
                  ` (${Math.round((new Date(lastRun.finishedAt).getTime() - new Date(lastRun.startedAt).getTime()) / 1000)}s)`}
              </div>
              <div className="num">
                Fetched {lastRun.fetchedCount} · New {lastRun.newCount} · Classified {lastRun.classifiedCount} · Deep
                analysis {lastRun.deepAnalysisCount} · Expired {lastRun.deletedCount}
              </div>
              {engineStatus?.portfolioContext && (
                <div>Scoring against: {engineStatus.portfolioContext.tickers.join(", ") || "no holdings yet"}</div>
              )}
              {lastRun.errors.length > 0 && (
                <details className="mt-1">
                  <summary style={{ color: "var(--warning)", cursor: "pointer" }}>{lastRun.errors.length} warning(s) from last run</summary>
                  <ul className="mt-1 space-y-0.5 pl-3" style={{ color: "var(--text-muted)" }}>
                    {lastRun.errors.map((e, i) => (
                      <li key={i}>• {e}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          ) : (
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              No ingestion runs yet — the engine ticks every 5 minutes automatically.
            </p>
          )}
        </div>
      </Panel>

      <Panel title="Data sources">
        <ul className="space-y-2 text-sm" style={{ color: "var(--text-secondary)" }}>
          <li>• Live prices &amp; historical bars — Alpaca Market Data API (IEX real-time feed).</li>
          <li>• News — merged from every source configured in &quot;News sources&quot; above.</li>
          <li>• Market cap, P/E, 52-week range, beta, company overview — Yahoo Finance (no key required).</li>
          <li>• Index tiles (S&amp;P 500, Nasdaq, Dow, Russell 2000) use ETF proxies (SPY/QQQ/DIA/IWM), not the literal index value.</li>
          <li>• Not available in this version: realized gains/sell history, a whole-market screener, and earnings estimates.</li>
        </ul>
      </Panel>

      <Panel title="Local data">
        <p className="mb-3 text-sm" style={{ color: "var(--text-secondary)" }}>
          Your portfolio and watchlist live in this browser&apos;s storage. A copy of your current holdings/sectors
          (ticker list only, no amounts) and the news archive are also kept in a local SQLite file on the server
          (<code className="num">web/data/news_engine.db</code>) so the background news engine can score relevance
          without this tab being open. Nothing leaves this machine — no accounts, no cloud.
        </p>
        <button
          onClick={() => {
            clearAllLocalData();
            setCleared(true);
            setTimeout(() => window.location.reload(), 600);
          }}
          className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium"
          style={{ background: "var(--loss-wash)", color: "var(--loss)" }}
        >
          <TrashIcon className="h-3.5 w-3.5" />
          {cleared ? "Cleared — reloading…" : "Clear portfolio & watchlist"}
        </button>
      </Panel>
    </div>
  );
}
