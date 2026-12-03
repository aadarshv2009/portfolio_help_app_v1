const SERIES_VARS = ["--series-1", "--series-2", "--series-3", "--series-4", "--series-5", "--series-6", "--series-7", "--series-8"];

export default function SectorExposure({
  weights,
  sectorMap,
}: {
  weights: Record<string, number>;
  sectorMap: Record<string, string>;
}) {
  const sectorWeights: Record<string, number> = {};
  for (const [ticker, w] of Object.entries(weights)) {
    const sector = sectorMap[ticker] ?? "Unknown";
    sectorWeights[sector] = (sectorWeights[sector] ?? 0) + w;
  }
  const sorted = Object.entries(sectorWeights).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-2.5">
      {sorted.map(([sector, w], i) => (
        <div key={sector}>
          <div className="mb-1 flex justify-between text-xs">
            <span>{sector}</span>
            <span className="num" style={{ color: "var(--text-secondary)" }}>
              {(w * 100).toFixed(1)}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: "var(--bg-surface-raised)" }}>
            <div
              className="h-full rounded-full"
              style={{ width: `${w * 100}%`, background: `var(${SERIES_VARS[i % 8]})` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
