"use client";

import { useWatchlist } from "@/lib/clientStore";
import Panel from "../../components/shell/Panel";
import WatchlistTable from "../../components/watchlist/WatchlistTable";

export default function WatchlistPage() {
  const { tickers, remove, hydrated } = useWatchlist();

  if (!hydrated) return null;

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-lg font-semibold">Watchlist</h1>
      <p className="mb-4 text-sm" style={{ color: "var(--text-secondary)" }}>
        Use the search bar (⌘K) to add a symbol.
      </p>
      <Panel>
        <WatchlistTable tickers={tickers} onRemove={remove} />
      </Panel>
    </div>
  );
}
