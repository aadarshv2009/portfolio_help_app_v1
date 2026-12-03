import InfoTooltip from "../InfoTooltip";
import DataSourceBadge from "../shell/DataSourceBadge";
import { GLOSSARY } from "@/lib/glossary";
import { formatUSD, formatNumber } from "@/lib/format";
import type { Snapshot } from "@/lib/alpaca";
import type { Fundamentals } from "@/lib/fundamentals";

function Stat({ label, value, glossary }: { label: string; value: string; glossary?: string }) {
  return (
    <div>
      <div className="flex items-center text-xs" style={{ color: "var(--text-muted)" }}>
        {label}
        {glossary && <InfoTooltip term={glossary} />}
      </div>
      <div className="num mt-0.5 text-sm font-medium">{value}</div>
    </div>
  );
}

export default function KeyStats({ snapshot, fundamentals }: { snapshot: Snapshot | null; fundamentals: Fundamentals | null }) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Open" value={snapshot?.open != null ? formatUSD(snapshot.open) : "—"} />
        <Stat label="High" value={snapshot?.high != null ? formatUSD(snapshot.high) : "—"} />
        <Stat label="Low" value={snapshot?.low != null ? formatUSD(snapshot.low) : "—"} />
        <Stat label="Prev. close" value={snapshot?.prevClose != null ? formatUSD(snapshot.prevClose) : "—"} />
        <Stat label="Volume" value={snapshot?.volume != null ? formatNumber(snapshot.volume) : "—"} />
        <Stat
          label="Market cap"
          value={fundamentals?.marketCap != null ? formatUSD(fundamentals.marketCap, { compact: true }) : "Not available"}
          glossary={GLOSSARY["Market cap"]}
        />
        <Stat
          label="P/E ratio"
          value={fundamentals?.trailingPE != null ? fundamentals.trailingPE.toFixed(1) : "Not available"}
          glossary={GLOSSARY["P/E ratio"]}
        />
        <Stat
          label="52-week range"
          value={
            fundamentals?.fiftyTwoWeekLow != null && fundamentals?.fiftyTwoWeekHigh != null
              ? `${formatUSD(fundamentals.fiftyTwoWeekLow)} – ${formatUSD(fundamentals.fiftyTwoWeekHigh)}`
              : "Not available"
          }
          glossary={GLOSSARY["52-week range"]}
        />
      </div>
      <div className="mt-3">
        <DataSourceBadge source="yahoo" />
      </div>
    </div>
  );
}
