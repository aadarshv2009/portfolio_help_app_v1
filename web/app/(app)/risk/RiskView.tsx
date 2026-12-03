"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePortfolioHoldings } from "@/lib/clientStore";
import Panel from "../../components/shell/Panel";
import StatCard from "../../components/StatCard";
import CorrelationMatrix from "../../components/risk/CorrelationMatrix";
import { GLOSSARY } from "@/lib/glossary";
import { formatUSD } from "@/lib/format";
import type { Metrics } from "@/lib/portfolioEngine";

type AnalyzeResponse = {
  metrics: Metrics;
  risk: { beta: number | null; var95: number; var99: number; benchmark: string };
  totalValue: number;
};

export default function RiskView() {
  const { holdings, hydrated } = usePortfolioHoldings();
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    if (holdings.length === 0) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ holdings }),
    })
      .then((r) => r.json())
      .then((data) => setResult(data.error ? null : data))
      .catch(() => setResult(null))
      .finally(() => setLoading(false));
  }, [hydrated, holdings]);

  if (!hydrated || loading) {
    return <div className="mx-auto h-64 max-w-4xl animate-pulse rounded-lg" style={{ background: "var(--bg-surface)" }} />;
  }

  if (holdings.length === 0 || !result) {
    return (
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Add holdings on the{" "}
          <Link href="/portfolio" style={{ color: "var(--accent)" }}>
            Portfolio
          </Link>{" "}
          page to see risk analytics.
        </p>
      </div>
    );
  }

  const { metrics, risk, totalValue } = result;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="text-lg font-semibold">Risk Analytics</h1>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          label="Volatility"
          value={`${(metrics.annualizedVolatility * 100).toFixed(1)}%`}
          interpretation="Annualized standard deviation of daily returns"
          glossary={GLOSSARY["Volatility"]}
        />
        <StatCard
          label="Sharpe ratio"
          value={metrics.sharpeRatio.toFixed(2)}
          interpretation="Return earned per unit of risk taken"
          glossary={GLOSSARY["Sharpe ratio"]}
        />
        <StatCard
          label="Max drawdown"
          value={`${(metrics.maxDrawdown * 100).toFixed(1)}%`}
          interpretation="Worst peak-to-trough decline in the period"
          glossary={GLOSSARY["Max drawdown"]}
        />
        <StatCard
          label={`Beta vs ${risk.benchmark}`}
          value={risk.beta != null ? risk.beta.toFixed(2) : "Not available"}
          interpretation="Sensitivity to overall market moves"
          glossary={GLOSSARY["Beta"]}
        />
        <StatCard
          label="95% 1-day VaR"
          value={formatUSD(risk.var95)}
          interpretation={`${(0.05 * 100).toFixed(0)}% of days historically lost more than this`}
          glossary={GLOSSARY["Value at Risk (VaR)"]}
        />
        <StatCard
          label="99% 1-day VaR"
          value={formatUSD(risk.var99)}
          interpretation="A rarer, more severe single-day loss estimate"
          glossary={GLOSSARY["Value at Risk (VaR)"]}
        />
      </div>

      <Panel title="Correlation matrix">
        <CorrelationMatrix tickers={metrics.correlationMatrix.tickers} values={metrics.correlationMatrix.values} />
      </Panel>

      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
        All figures are computed from {metrics.dates.length} days of historical price data for your current holdings
        (total value {formatUSD(totalValue)}). Past performance does not predict future results.
      </p>
    </div>
  );
}
