import { formatPercent } from "@/lib/format";
import type { Snapshot } from "@/lib/alpaca";

export default function SectorHeatmap({
  sectors,
  snapshots,
}: {
  sectors: Record<string, string>;
  snapshots: Record<string, Snapshot>;
}) {
  const bySector: Record<string, { tickers: string[]; changes: number[] }> = {};
  for (const [ticker, sector] of Object.entries(sectors)) {
    const changePct = snapshots[ticker]?.changePct;
    if (changePct == null) continue;
    bySector[sector] ??= { tickers: [], changes: [] };
    bySector[sector].tickers.push(ticker);
    bySector[sector].changes.push(changePct);
  }

  const cells = Object.entries(bySector).map(([sector, { tickers, changes }]) => ({
    sector,
    tickers,
    avgChange: changes.reduce((a, b) => a + b, 0) / changes.length,
  }));

  if (cells.length === 0) {
    return (
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        Add holdings or watchlist symbols to see sector performance.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {cells.map((cell) => {
        const intensity = Math.min(Math.abs(cell.avgChange) / 0.03, 1);
        const base = cell.avgChange >= 0 ? "22, 199, 132" : "228, 84, 76";
        return (
          <div
            key={cell.sector}
            className="rounded-md p-3"
            style={{ background: `rgba(${base}, ${0.08 + intensity * 0.22})`, border: "1px solid var(--border-hairline)" }}
          >
            <div className="text-xs font-medium">{cell.sector}</div>
            <div className="num mt-1 text-sm font-semibold" style={{ color: cell.avgChange >= 0 ? "var(--gain)" : "var(--loss)" }}>
              {formatPercent(cell.avgChange)}
            </div>
            <div className="mt-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
              {cell.tickers.join(", ")}
            </div>
          </div>
        );
      })}
    </div>
  );
}
