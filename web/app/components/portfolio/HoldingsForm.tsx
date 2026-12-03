"use client";

import { useState } from "react";
import type { PortfolioHolding } from "@/lib/clientStore";

type Row = { ticker: string; amount: string; shares: string; purchaseDate: string };

function toRows(holdings: PortfolioHolding[]): Row[] {
  if (holdings.length === 0) {
    return [
      { ticker: "AAPL", amount: "1000", shares: "", purchaseDate: "" },
      { ticker: "VTI", amount: "1000", shares: "", purchaseDate: "" },
    ];
  }
  return holdings.map((h) => ({
    ticker: h.ticker,
    amount: String(h.amount),
    shares: h.shares != null ? String(h.shares) : "",
    purchaseDate: h.purchaseDate ?? "",
  }));
}

export default function HoldingsForm({
  initialHoldings,
  initialMonthlyContribution,
  onSave,
  loading,
  error,
}: {
  initialHoldings: PortfolioHolding[];
  initialMonthlyContribution: number;
  onSave: (holdings: PortfolioHolding[], monthlyContribution: number) => void;
  loading: boolean;
  error: string | null;
}) {
  const [rows, setRows] = useState<Row[]>(() => toRows(initialHoldings));
  const [monthlyContribution, setMonthlyContribution] = useState(
    initialMonthlyContribution > 0 ? String(initialMonthlyContribution) : ""
  );

  function updateRow(i: number, field: keyof Row, value: string) {
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)));
  }

  function addRow() {
    setRows((r) => [...r, { ticker: "", amount: "", shares: "", purchaseDate: "" }]);
  }

  function removeRow(i: number) {
    setRows((r) => r.filter((_, idx) => idx !== i));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const holdings: PortfolioHolding[] = rows
      .map((r) => ({
        ticker: r.ticker.trim().toUpperCase(),
        amount: parseFloat(r.amount),
        shares: r.shares ? parseFloat(r.shares) : undefined,
        purchaseDate: r.purchaseDate || undefined,
      }))
      .filter((r) => r.ticker && r.amount > 0);
    if (holdings.length === 0) return;
    onSave(holdings, parseFloat(monthlyContribution) || 0);
  }

  const inputStyle = {
    background: "var(--bg-surface-raised)",
    border: "1px solid var(--border-hairline)",
    color: "var(--text-primary)",
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl">
      <h2 className="text-sm font-semibold">What do you own?</h2>
      <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
        Enter each ticker and how much you&apos;ve invested. Shares + purchase date are optional — add them to see
        real unrealized gain/loss.
      </p>

      <div className="mt-4 space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <input
              value={row.ticker}
              onChange={(e) => updateRow(i, "ticker", e.target.value)}
              placeholder="Ticker"
              className="w-24 rounded-md px-3 py-2 text-sm uppercase"
              style={inputStyle}
            />
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <span style={{ color: "var(--text-muted)" }}>$</span>
              <input
                value={row.amount}
                onChange={(e) => updateRow(i, "amount", e.target.value)}
                placeholder="Amount invested"
                inputMode="decimal"
                className="min-w-0 flex-1 rounded-md px-3 py-2 text-sm"
                style={inputStyle}
              />
            </div>
            <input
              value={row.shares}
              onChange={(e) => updateRow(i, "shares", e.target.value)}
              placeholder="Shares (optional)"
              inputMode="decimal"
              className="w-32 rounded-md px-3 py-2 text-sm"
              style={inputStyle}
            />
            <input
              value={row.purchaseDate}
              onChange={(e) => updateRow(i, "purchaseDate", e.target.value)}
              type="date"
              className="w-36 rounded-md px-2 py-2 text-xs"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => removeRow(i)}
              aria-label="Remove holding"
              className="rounded-md px-2 py-2 text-sm"
              style={{ color: "var(--text-muted)" }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <button type="button" onClick={addRow} className="mt-3 text-sm font-medium" style={{ color: "var(--accent)" }}>
        + Add another holding
      </button>

      <h2 className="mt-8 text-sm font-semibold">Investing going forward (optional)</h2>
      <div className="mt-3 flex items-center gap-2">
        <span style={{ color: "var(--text-muted)" }}>$</span>
        <input
          value={monthlyContribution}
          onChange={(e) => setMonthlyContribution(e.target.value)}
          placeholder="Amount per month"
          inputMode="decimal"
          className="w-48 rounded-md px-3 py-2 text-sm"
          style={inputStyle}
        />
        <span className="text-sm" style={{ color: "var(--text-muted)" }}>
          / month
        </span>
      </div>

      {error && (
        <div className="mt-4 rounded-md px-3 py-2 text-sm" style={{ background: "var(--loss-wash)", color: "var(--loss)" }}>
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-6 rounded-md px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
        style={{ background: "var(--accent)", color: "#fff" }}
      >
        {loading ? "Analyzing…" : "Analyze portfolio"}
      </button>
    </form>
  );
}
