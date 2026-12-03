"use client";

import { useWatchlist } from "@/lib/clientStore";
import { PlusIcon } from "../shell/icons";

export default function WatchlistButton({ symbol }: { symbol: string }) {
  const { tickers, add, remove, hydrated } = useWatchlist();
  const inList = tickers.includes(symbol);

  if (!hydrated) return null;

  return (
    <button
      onClick={() => (inList ? remove(symbol) : add(symbol))}
      className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
      style={{
        background: inList ? "var(--accent-wash)" : "var(--bg-surface-raised)",
        color: inList ? "var(--accent)" : "var(--text-secondary)",
        border: "1px solid var(--border-hairline)",
      }}
    >
      <PlusIcon className="h-3.5 w-3.5" style={{ transform: inList ? "rotate(45deg)" : undefined }} />
      {inList ? "Remove from watchlist" : "Add to watchlist"}
    </button>
  );
}
