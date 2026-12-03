"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PricePoint } from "@/lib/portfolioEngine";

export default function BenchmarkChart({
  portfolio,
  benchmark,
  benchmarkLabel,
}: {
  portfolio: PricePoint[];
  benchmark: PricePoint[];
  benchmarkLabel: string;
}) {
  const benchByDate = new Map(benchmark.map((p) => [p.date, p.close]));
  const step = Math.max(1, Math.floor(portfolio.length / 180));
  const chartData = portfolio
    .filter((_, i) => i % step === 0)
    .map((p) => ({ date: p.date, portfolio: p.close, benchmark: benchByDate.get(p.date) ?? null }));

  return (
    <div style={{ width: "100%", height: 240 }}>
      <ResponsiveContainer>
        <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--gridline)" vertical={false} />
          <XAxis dataKey="date" tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={{ stroke: "var(--baseline)" }} tickLine={false} minTickGap={60} />
          <YAxis tickFormatter={(v) => `${v.toFixed(1)}x`} tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
          <Tooltip
            formatter={(value, name) => [`${Number(value).toFixed(2)}x`, name === "portfolio" ? "Your portfolio" : benchmarkLabel]}
            contentStyle={{ background: "var(--bg-surface)", border: "1px solid var(--border-hairline)", borderRadius: 8, fontSize: 12 }}
          />
          <Line type="monotone" dataKey="portfolio" stroke="var(--accent)" strokeWidth={2} dot={false} name="portfolio" />
          <Line type="monotone" dataKey="benchmark" stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="4 3" dot={false} name="benchmark" />
        </LineChart>
      </ResponsiveContainer>
      <div className="mt-2 flex gap-4 text-xs" style={{ color: "var(--text-secondary)" }}>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-3" style={{ background: "var(--accent)" }} /> Your portfolio
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-3" style={{ background: "var(--text-muted)" }} /> {benchmarkLabel} (ETF proxy)
        </span>
      </div>
    </div>
  );
}
