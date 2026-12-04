"use client";

import { useEffect, useState } from "react";
import { timeAgo } from "@/lib/format";
import type { ArticleRow } from "@/lib/news/repo";

const PAGE_SIZE = 20;

export default function ArchiveSearch() {
  const [q, setQ] = useState("");
  const [symbol, setSymbol] = useState("");
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<ArticleRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
    if (q.trim()) params.set("q", q.trim());
    if (symbol.trim()) params.set("symbol", symbol.trim());
    const handle = setTimeout(() => {
      fetch(`/api/news/archive?${params}`)
        .then((r) => r.json())
        .then((d) => {
          setItems(d.items ?? []);
          setTotal(d.total ?? 0);
        })
        .catch(() => {
          setItems([]);
          setTotal(0);
        })
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(handle);
  }, [q, symbol, offset]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOffset(0);
          }}
          placeholder="Search headlines & summaries…"
          className="min-w-0 flex-1 rounded-md px-3 py-1.5 text-sm"
          style={{ background: "var(--bg-surface-raised)", border: "1px solid var(--border-hairline)" }}
        />
        <input
          value={symbol}
          onChange={(e) => {
            setSymbol(e.target.value.toUpperCase());
            setOffset(0);
          }}
          placeholder="Symbol (e.g. AAPL)"
          className="w-36 rounded-md px-3 py-1.5 text-sm uppercase"
          style={{ background: "var(--bg-surface-raised)", border: "1px solid var(--border-hairline)" }}
        />
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-md" style={{ background: "var(--bg-surface-raised)" }} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          No archived articles match.
        </p>
      ) : (
        <div className="space-y-1">
          {items.map((a) => (
            <a
              key={a.id}
              href={a.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 rounded-md px-2 py-2 text-sm"
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <span className="min-w-0 flex-1 truncate">{a.headline}</span>
              <span className="shrink-0 text-xs" style={{ color: "var(--text-muted)" }}>
                {a.source} · {timeAgo(a.publishedAt)}
              </span>
            </a>
          ))}
        </div>
      )}

      {total > PAGE_SIZE && (
        <div className="mt-3 flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
          <span>
            {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total}
          </span>
          <div className="flex gap-2">
            <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))} className="disabled:opacity-40">
              ← Prev
            </button>
            <button disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset(offset + PAGE_SIZE)} className="disabled:opacity-40">
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
