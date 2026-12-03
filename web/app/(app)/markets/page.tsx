"use client";

import { useEffect, useState } from "react";
import { useWatchlist } from "@/lib/clientStore";
import Panel from "../../components/shell/Panel";
import IndexTile from "../../components/markets/IndexTile";
import WatchlistTable from "../../components/watchlist/WatchlistTable";
import type { Snapshot } from "@/lib/alpaca";

const INDEX_PROXIES = ["SPY", "QQQ", "DIA", "IWM"];

export default function MarketsPage() {
  const { tickers, hydrated } = useWatchlist();
  const [snapshots, setSnapshots] = useState<Record<string, Snapshot>>({});

  useEffect(() => {
    let cancelled = false;
    function poll() {
      fetch(`/api/snapshots?symbols=${INDEX_PROXIES.join(",")}`)
        .then((r) => r.json())
        .then((data) => {
          if (!cancelled) setSnapshots(data.snapshots ?? {});
        })
        .catch(() => {});
    }
    poll();
    const id = setInterval(poll, 30_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="mb-1 text-lg font-semibold">Markets</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Alpaca&apos;s market data doesn&apos;t expose raw index values, so the major indices are tracked via their
          corresponding ETFs. There&apos;s no general market screener on this data tier — browse your watchlist below,
          or search any symbol directly.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {INDEX_PROXIES.map((symbol) => (
          <IndexTile key={symbol} symbol={symbol} snapshot={snapshots[symbol] ?? null} />
        ))}
      </div>

      <Panel title="Your watchlist">
        {hydrated ? <WatchlistTable tickers={tickers} /> : null}
      </Panel>
    </div>
  );
}
