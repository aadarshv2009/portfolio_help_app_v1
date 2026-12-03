import Link from "next/link";
import PriceChange from "../shell/PriceChange";
import { formatUSD } from "@/lib/format";
import type { Snapshot } from "@/lib/alpaca";

const INDEX_LABELS: Record<string, string> = {
  SPY: "S&P 500",
  QQQ: "Nasdaq 100",
  DIA: "Dow Jones",
  IWM: "Russell 2000",
};

export default function IndexTile({ symbol, snapshot }: { symbol: string; snapshot: Snapshot | null }) {
  return (
    <Link
      href={`/research/${symbol}`}
      className="block rounded-lg p-3 transition-colors"
      style={{ background: "var(--bg-surface)", border: "1px solid var(--border-hairline)" }}
    >
      <div className="flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
        <span>{INDEX_LABELS[symbol] ?? symbol}</span>
        <span>ETF proxy</span>
      </div>
      <div className="num mt-1 text-lg font-semibold">{snapshot?.price != null ? formatUSD(snapshot.price) : "—"}</div>
      <PriceChange changeAbs={snapshot?.changeAbs ?? null} changePct={snapshot?.changePct ?? null} />
    </Link>
  );
}
