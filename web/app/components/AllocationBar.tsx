const SERIES_VARS = [
  "--series-1",
  "--series-2",
  "--series-3",
  "--series-4",
  "--series-5",
  "--series-6",
  "--series-7",
  "--series-8",
];

export default function AllocationBar({ weights }: { weights: Record<string, number> }) {
  const entries = Object.entries(weights).sort((a, b) => b[1] - a[1]);
  const overflow = entries.length > 8;
  const shown = overflow ? entries.slice(0, 7) : entries;
  const other = overflow ? entries.slice(7).reduce((sum, [, w]) => sum + w, 0) : 0;
  const segments = overflow ? [...shown, ["Other", other] as [string, number]] : shown;

  return (
    <div>
      <div className="flex h-9 w-full overflow-hidden rounded-lg" style={{ gap: 2, background: "var(--bg-surface)" }}>
        {segments.map(([ticker, w], i) => {
          const color = i < 8 ? `var(${SERIES_VARS[i]})` : "var(--text-muted)";
          const pct = w * 100;
          return (
            <div
              key={ticker}
              className="relative flex items-center justify-center text-[11px] font-semibold"
              style={{ width: `${pct}%`, background: color, minWidth: pct > 0 ? 2 : 0, color: "#fff" }}
              title={`${ticker}: ${pct.toFixed(1)}%`}
            >
              {pct >= 8 ? `${ticker}` : null}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
        {segments.map(([ticker, w], i) => {
          const color = i < 8 ? `var(${SERIES_VARS[i]})` : "var(--text-muted)";
          return (
            <span key={ticker} className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: color }} />
              {ticker} · {(w * 100).toFixed(1)}%
            </span>
          );
        })}
      </div>
    </div>
  );
}
