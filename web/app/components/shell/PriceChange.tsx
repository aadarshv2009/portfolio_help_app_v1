import { formatPercent, formatUSD } from "@/lib/format";

export function ChangeColor({ value, children }: { value: number | null; children: React.ReactNode }) {
  const color = value == null ? "var(--text-secondary)" : value >= 0 ? "var(--gain)" : "var(--loss)";
  return (
    <span className="num" style={{ color }}>
      {children}
    </span>
  );
}

export default function PriceChange({
  changeAbs,
  changePct,
  size = "sm",
}: {
  changeAbs: number | null;
  changePct: number | null;
  size?: "sm" | "md";
}) {
  if (changeAbs == null || changePct == null) {
    return <span style={{ color: "var(--text-muted)" }}>—</span>;
  }
  const cls = size === "md" ? "text-base" : "text-sm";
  return (
    <ChangeColor value={changeAbs}>
      <span className={cls}>
        {changeAbs >= 0 ? "+" : ""}
        {formatUSD(changeAbs)} ({formatPercent(changePct)})
      </span>
    </ChangeColor>
  );
}
