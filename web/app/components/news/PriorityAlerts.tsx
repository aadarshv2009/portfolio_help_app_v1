"use client";

import { useEffect, useState } from "react";
import { timeAgo } from "@/lib/format";
import type { ArticleRow } from "@/lib/news/repo";

function ScoreBadge({ label, value }: { label: string; value: number }) {
  const color = value >= 70 ? "var(--loss)" : value >= 40 ? "var(--warning)" : "var(--text-muted)";
  return (
    <span className="inline-flex items-center gap-1 text-[11px]" style={{ color }}>
      {label} <span className="num font-semibold">{value}</span>
    </span>
  );
}

function AlertCard({ article }: { article: ArticleRow }) {
  return (
    <a
      href={article.url}
      target="_blank"
      rel="noreferrer"
      className="block rounded-md p-3 transition-colors"
      style={{ border: "1px solid var(--border-hairline)", background: "transparent" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-medium leading-snug">{article.headline}</div>
        <span className="num shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold" style={{ background: "var(--accent-wash)", color: "var(--accent)" }}>
          {article.priorityScore}
        </span>
      </div>
      {article.explanation && (
        <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {article.explanation}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {article.affectedHoldings.map((h) => (
          <span
            key={h.ticker}
            className="rounded px-1.5 py-0.5 text-[11px] font-medium"
            style={{
              background: h.relationship === "direct" ? "var(--accent-wash)" : "var(--bg-surface-raised)",
              color: h.relationship === "direct" ? "var(--accent)" : "var(--text-secondary)",
            }}
            title={`${h.relationship} link, ${h.confidence} confidence`}
          >
            {h.ticker} · {h.relationship} ({h.confidence})
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px]" style={{ color: "var(--text-muted)" }}>
        <span>{article.source}</span>
        <span>· {timeAgo(article.publishedAt)}</span>
        {article.marketSignificance != null && <ScoreBadge label="Significance" value={article.marketSignificance} />}
        {article.urgency != null && <ScoreBadge label="Urgency" value={article.urgency} />}
        {article.reliability != null && <span>· reliability {article.reliability} (heuristic)</span>}
        {article.deepAnalysisDone && <span style={{ color: "var(--gain)" }}>· deep analysis</span>}
      </div>
    </a>
  );
}

export default function PriorityAlerts() {
  const [articles, setArticles] = useState<ArticleRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    function poll() {
      fetch("/api/news/priority?limit=8")
        .then((r) => r.json())
        .then((d) => {
          if (!cancelled) setArticles(d.articles ?? []);
        })
        .catch(() => {
          if (!cancelled) setArticles([]);
        });
    }
    poll();
    const id = setInterval(poll, 60_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  if (articles == null) {
    return (
      <div className="space-y-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-md" style={{ background: "var(--bg-surface-raised)" }} />
        ))}
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        Nothing flagged as high-priority right now — the background engine checks every few minutes.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {articles.map((a) => (
        <AlertCard key={a.id} article={a} />
      ))}
    </div>
  );
}
