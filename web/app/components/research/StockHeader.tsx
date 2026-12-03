import Image from "next/image";
import PriceChange from "../shell/PriceChange";
import DataSourceBadge from "../shell/DataSourceBadge";
import { formatUSD } from "@/lib/format";
import type { Snapshot } from "@/lib/alpaca";

export default function StockHeader({
  symbol,
  longName,
  logoUrl,
  snapshot,
}: {
  symbol: string;
  longName: string | null;
  logoUrl: string | null;
  snapshot: Snapshot | null;
}) {
  return (
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        {logoUrl ? (
          <Image
            src={logoUrl}
            alt=""
            width={40}
            height={40}
            className="rounded-md"
            style={{ background: "var(--bg-surface-raised)", border: "1px solid var(--border-hairline)" }}
            unoptimized
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.visibility = "hidden";
            }}
          />
        ) : (
          <div
            className="flex h-10 w-10 items-center justify-center rounded-md text-xs font-semibold"
            style={{ background: "var(--bg-surface-raised)", border: "1px solid var(--border-hairline)" }}
          >
            {symbol.slice(0, 2)}
          </div>
        )}
        <div>
          <div className="flex items-baseline gap-2">
            <h1 className="text-xl font-semibold">{symbol}</h1>
            {longName && (
              <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                {longName}
              </span>
            )}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="num text-2xl font-semibold">
              {snapshot?.price != null ? formatUSD(snapshot.price) : "—"}
            </span>
            <PriceChange changeAbs={snapshot?.changeAbs ?? null} changePct={snapshot?.changePct ?? null} size="md" />
          </div>
        </div>
      </div>
      <DataSourceBadge source="live" asOf={snapshot?.priceAsOf ?? null} />
    </div>
  );
}
