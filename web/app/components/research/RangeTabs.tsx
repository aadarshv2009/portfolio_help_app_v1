import { CHART_RANGES, type ChartRange } from "@/lib/ranges";

export default function RangeTabs({ value, onChange }: { value: ChartRange; onChange: (r: ChartRange) => void }) {
  return (
    <div className="flex gap-1">
      {CHART_RANGES.map((r) => (
        <button
          key={r}
          onClick={() => onChange(r)}
          className="rounded px-2.5 py-1 text-xs font-medium transition-colors"
          style={{
            background: value === r ? "var(--accent-wash)" : "transparent",
            color: value === r ? "var(--accent)" : "var(--text-secondary)",
          }}
        >
          {r}
        </button>
      ))}
    </div>
  );
}
