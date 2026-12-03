import Link from "next/link";
import { ChangeColor } from "../shell/PriceChange";
import { formatPercent, formatUSD } from "@/lib/format";
import type { Snapshot } from "@/lib/alpaca";

export default function MoversList({ snapshots }: { snapshots: Record<string, Snapshot> }) {
  const entries = Object.values(snapshots).filter((s) => s.changePct != null);
  if (entries.length === 0) {
    return (
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        Add holdings or watchlist symbols to see movers.
      </p>
    );
  }
  const sorted = [...entries].sort((a, b) => (b.changePct ?? 0) - (a.changePct ?? 0));
  const gainers = sorted.slice(0, 3);
  const losers = sorted.slice(-3).reverse();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <div className="mb-2 text-xs font-medium" style={{ color: "var(--text-muted)" }}>
          Top gainers
        </div>
        {gainers.map((s) => (
          <Row key={s.symbol} snapshot={s} />
        ))}
      </div>
      <div>
        <div className="mb-2 text-xs font-medium" style={{ color: "var(--text-muted)" }}>
          Top losers
        </div>
        {losers.map((s) => (
          <Row key={s.symbol} snapshot={s} />
        ))}
      </div>
    </div>
  );
}

function Row({ snapshot }: { snapshot: Snapshot }) {
  return (
    <Link href={`/research/${snapshot.symbol}`} className="flex items-center justify-between py-1.5 text-sm">
      <span className="font-medium">{snapshot.symbol}</span>
      <span className="flex items-center gap-2">
        <span className="num" style={{ color: "var(--text-secondary)" }}>
          {snapshot.price != null ? formatUSD(snapshot.price) : "—"}
        </span>
        <ChangeColor value={snapshot.changePct}>{snapshot.changePct != null ? formatPercent(snapshot.changePct) : "—"}</ChangeColor>
      </span>
    </Link>
  );
}
