"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Sparkline from "../charts/Sparkline";
import PriceChange from "../shell/PriceChange";
import { formatUSD, formatNumber } from "@/lib/format";
import type { Snapshot } from "@/lib/alpaca";

export default function WatchlistTable({
  tickers,
  onRemove,
  compact = false,
}: {
  tickers: string[];
  onRemove?: (ticker: string) => void;
  compact?: boolean;
}) {
  const [snapshots, setSnapshots] = useState<Record<string, Snapshot>>({});
  const [sparkData, setSparkData] = useState<Record<string, { v: number }[]>>({});
  const tickersKey = useMemo(() => tickers.join(","), [tickers]);

  useEffect(() => {
    if (tickersKey.length === 0) return;
    let cancelled = false;
    const list = tickersKey.split(",");

    fetch(`/api/snapshots?symbols=${tickersKey}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setSnapshots(data.snapshots ?? {});
      })
      .catch(() => {});

    Promise.all(
      list.map((t) =>
        fetch(`/api/bars?symbol=${t}&range=1M`)
          .then((r) => r.json())
          .then((data) => [t, (data.bars ?? []).map((b: { c: number }) => ({ v: b.c }))] as const)
          .catch(() => [t, []] as const)
      )
    ).then((pairs) => {
      if (!cancelled) setSparkData(Object.fromEntries(pairs));
    });

    return () => {
      cancelled = true;
    };
  }, [tickersKey]);

  if (tickers.length === 0) {
    return (
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        Your watchlist is empty. Use the search bar to add symbols.
      </p>
    );
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs" style={{ color: "var(--text-muted)" }}>
          <th className="pb-2 font-medium">Symbol</th>
          <th className="pb-2 font-medium">Price</th>
          <th className="pb-2 font-medium">Change</th>
          {!compact && <th className="pb-2 font-medium">Volume</th>}
          <th className="pb-2 font-medium">Trend</th>
          <th className="pb-2" />
        </tr>
      </thead>
      <tbody>
        {tickers.map((t) => {
          const s = snapshots[t];
          return (
            <tr key={t} style={{ borderTop: "1px solid var(--border-hairline)" }}>
              <td className="py-2.5">
                <Link href={`/research/${t}`} className="font-medium">
                  {t}
                </Link>
              </td>
              <td className="num py-2.5">{s?.price != null ? formatUSD(s.price) : "—"}</td>
              <td className="py-2.5">
                <PriceChange changeAbs={s?.changeAbs ?? null} changePct={s?.changePct ?? null} />
              </td>
              {!compact && <td className="num py-2.5" style={{ color: "var(--text-secondary)" }}>{s?.volume != null ? formatNumber(s.volume) : "—"}</td>}
              <td className="py-2.5">
                <Sparkline data={sparkData[t] ?? []} positive={(s?.changePct ?? 0) >= 0} />
              </td>
              <td className="py-2.5 text-right">
                {onRemove && (
                  <button onClick={() => onRemove(t)} className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Remove
                  </button>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
