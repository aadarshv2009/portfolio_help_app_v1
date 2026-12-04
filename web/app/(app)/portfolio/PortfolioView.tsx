"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePortfolioHoldings, type PortfolioHolding } from "@/lib/clientStore";
import HoldingsForm from "../../components/portfolio/HoldingsForm";
import HoldingsTable, { type HoldingDetail } from "../../components/portfolio/HoldingsTable";
import SectorExposure from "../../components/portfolio/SectorExposure";
import BenchmarkChart from "../../components/portfolio/BenchmarkChart";
import Panel from "../../components/shell/Panel";
import StatCard from "../../components/StatCard";
import AllocationBar from "../../components/AllocationBar";
import GrowthChart from "../../components/GrowthChart";
import ProjectionChart from "../../components/ProjectionChart";
import { GLOSSARY } from "@/lib/glossary";
import { volatilityLabel, sharpeLabel, drawdownLabel, diversificationLabel, type Metrics } from "@/lib/portfolioEngine";
import { formatUSD } from "@/lib/format";
import type { PricePoint } from "@/lib/portfolioEngine";

type AnalyzeResponse = {
  holdings: HoldingDetail[];
  weights: Record<string, number>;
  metrics: Metrics;
  sectorMap: Record<string, string>;
  flags: string[];
  totalValue: number;
  monthlyContribution: number;
  projection: { year: number; value: number }[] | null;
  risk: { beta: number | null; var95: number; var99: number; benchmark: string };
  benchmarkGrowth: PricePoint[];
};

export default function PortfolioView() {
  const { holdings, setAll, hydrated } = usePortfolioHoldings();
  const [monthlyContribution, setMonthlyContribution] = useState(0);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const runAnalysis = useCallback(async (hs: PortfolioHolding[], monthly: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ holdings: hs, monthlyContribution: monthly }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        setResult(null);
        return;
      }
      setResult(data);
      setMonthlyContribution(monthly);

      // Sync holdings/sectors to the server so the background news engine can score
      // relevance against them even when this tab isn't open. Fire-and-forget.
      fetch("/api/news/context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickers: hs.map((h) => h.ticker), sectors: data.sectorMap ?? {} }),
      }).catch(() => {});
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hydrated && holdings.length > 0 && !result && !loading) {
      runAnalysis(holdings, monthlyContribution);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, holdings]);

  function handleSave(hs: PortfolioHolding[], monthly: number) {
    setAll(hs);
    setEditing(false);
    runAnalysis(hs, monthly);
  }

  if (!hydrated) return null;

  if (holdings.length === 0 || editing) {
    return (
      <div className="mx-auto max-w-3xl">
        <HoldingsForm
          initialHoldings={holdings}
          initialMonthlyContribution={monthlyContribution}
          onSave={handleSave}
          loading={loading}
          error={error}
        />
      </div>
    );
  }

  if (loading && !result) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-24 animate-pulse rounded-lg" style={{ background: "var(--bg-surface)" }} />
        <div className="h-64 animate-pulse rounded-lg" style={{ background: "var(--bg-surface)" }} />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="mx-auto max-w-3xl">
        <p className="text-sm" style={{ color: "var(--loss)" }}>
          {error}
        </p>
        <button onClick={() => setEditing(true)} className="mt-3 text-sm" style={{ color: "var(--accent)" }}>
          Edit holdings
        </button>
      </div>
    );
  }

  const { metrics, weights, flags, totalValue, risk, benchmarkGrowth, holdings: holdingDetails, sectorMap } = result;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            Total value
          </div>
          <div className="num text-3xl font-semibold">{formatUSD(totalValue)}</div>
        </div>
        <button
          onClick={() => setEditing(true)}
          className="rounded-md px-3 py-1.5 text-sm font-medium"
          style={{ background: "var(--bg-surface-raised)", border: "1px solid var(--border-hairline)" }}
        >
          Edit holdings
        </button>
      </div>

      <Panel title="Asset allocation">
        <AllocationBar weights={weights} />
      </Panel>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Annualized return"
          value={`${(metrics.annualizedReturn * 100).toFixed(1)}%`}
          interpretation="How fast it grew per year, on average"
          glossary={GLOSSARY["Annualized return"]}
        />
        <StatCard
          label="Volatility"
          value={`${(metrics.annualizedVolatility * 100).toFixed(1)}%`}
          interpretation={volatilityLabel(metrics.annualizedVolatility)}
          glossary={GLOSSARY["Volatility"]}
        />
        <StatCard
          label="Sharpe ratio"
          value={metrics.sharpeRatio.toFixed(2)}
          interpretation={sharpeLabel(metrics.sharpeRatio)}
          glossary={GLOSSARY["Sharpe ratio"]}
        />
        <StatCard
          label="Max drawdown"
          value={`${(metrics.maxDrawdown * 100).toFixed(1)}%`}
          interpretation={drawdownLabel(metrics.maxDrawdown)}
          glossary={GLOSSARY["Max drawdown"]}
        />
      </div>

      <Panel title="Holdings">
        <HoldingsTable holdings={holdingDetails} weights={weights} />
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Sector exposure">
          <SectorExposure weights={weights} sectorMap={sectorMap} />
        </Panel>
        <Panel
          title="Risk summary"
          action={
            <Link href="/risk" className="text-xs font-medium" style={{ color: "var(--accent)" }}>
              Full risk analytics →
            </Link>
          }
        >
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span style={{ color: "var(--text-secondary)" }}>Beta vs {risk.benchmark}</span>
              <span className="num">{risk.beta != null ? risk.beta.toFixed(2) : "—"}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: "var(--text-secondary)" }}>95% 1-day VaR</span>
              <span className="num">{formatUSD(risk.var95)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: "var(--text-secondary)" }}>Diversification</span>
              <span className="num">{metrics.effectiveN.toFixed(1)} effective positions</span>
            </div>
            <p className="pt-1 text-xs" style={{ color: "var(--text-muted)" }}>
              {diversificationLabel(metrics.effectiveN, metrics.averagePairwiseCorrelation)}
            </p>
          </div>
        </Panel>
      </div>

      {flags.length > 0 && (
        <Panel title="Concentration flags">
          <div className="space-y-1.5">
            {flags.map((f) => (
              <div key={f} className="rounded-md px-3 py-2 text-xs" style={{ background: "var(--warning-wash)" }}>
                ⚠ {f}
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="Portfolio growth">
        <GrowthChart data={metrics.cumulativeGrowth} />
      </Panel>

      <Panel title={`Your portfolio vs ${risk.benchmark}`}>
        <BenchmarkChart portfolio={metrics.cumulativeGrowth} benchmark={benchmarkGrowth} benchmarkLabel={risk.benchmark} />
      </Panel>

      {monthlyContribution > 0 && result.projection && (
        <Panel title={`If you keep investing ${formatUSD(monthlyContribution)}/month`}>
          <p className="mb-2 text-xs" style={{ color: "var(--text-muted)" }}>
            A hypothetical projection assuming your portfolio keeps its historical annualized return of{" "}
            {(metrics.annualizedReturn * 100).toFixed(1)}% — not a guarantee of future results.
          </p>
          <ProjectionChart data={result.projection} />
        </Panel>
      )}

      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
        Educational tool only — not financial advice. Historical performance does not predict future returns.
      </p>
    </div>
  );
}
