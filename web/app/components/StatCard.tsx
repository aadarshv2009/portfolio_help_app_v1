import InfoTooltip from "./InfoTooltip";

export default function StatCard({
  label,
  value,
  interpretation,
  glossary,
}: {
  label: string;
  value: string;
  interpretation: string;
  glossary?: string;
}) {
  return (
    <div
      className="rounded-lg p-4"
      style={{ background: "var(--bg-surface)", border: "1px solid var(--border-hairline)" }}
    >
      <div className="flex items-center text-xs font-medium" style={{ color: "var(--text-muted)" }}>
        {label}
        {glossary && <InfoTooltip term={glossary} />}
      </div>
      <div className="num mt-1 text-2xl font-semibold">{value}</div>
      <div className="mt-1 text-xs leading-snug" style={{ color: "var(--text-muted)" }}>
        {interpretation}
      </div>
    </div>
  );
}
