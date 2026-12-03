import { timeAgo } from "@/lib/format";

export default function DataSourceBadge({
  source,
  asOf,
}: {
  source: "live" | "delayed" | "historical" | "yahoo";
  asOf?: string | null;
}) {
  const LABEL: Record<typeof source, string> = {
    live: "Live · IEX feed",
    delayed: "Delayed",
    historical: "Historical",
    yahoo: "Via Yahoo Finance",
  };
  const DOT: Record<typeof source, string> = {
    live: "var(--gain)",
    delayed: "var(--warning)",
    historical: "var(--text-muted)",
    yahoo: "var(--text-muted)",
  };
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px]" style={{ color: "var(--text-muted)" }}>
      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: DOT[source] }} />
      {LABEL[source]}
      {asOf && <span>· {timeAgo(asOf)}</span>}
    </span>
  );
}
