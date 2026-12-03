import { timeAgo } from "@/lib/format";
import type { NewsItem } from "@/lib/alpaca";

export default function NewsList({ items, emptyLabel }: { items: NewsItem[]; emptyLabel?: string }) {
  if (items.length === 0) {
    return (
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        {emptyLabel ?? "No recent news."}
      </p>
    );
  }
  return (
    <div className="space-y-3">
      {items.map((n) => (
        <a
          key={n.id}
          href={n.url}
          target="_blank"
          rel="noreferrer"
          className="block rounded-md p-2 transition-colors"
          style={{ background: "transparent" }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >
          <div className="text-sm font-medium leading-snug">{n.headline}</div>
          <div className="mt-1 flex items-center gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
            <span>{n.source}</span>
            <span>·</span>
            <span>{timeAgo(n.createdAt)}</span>
            {n.symbols.slice(0, 3).map((s) => (
              <span key={s} className="rounded px-1.5" style={{ background: "var(--bg-surface-raised)" }}>
                {s}
              </span>
            ))}
          </div>
        </a>
      ))}
    </div>
  );
}
