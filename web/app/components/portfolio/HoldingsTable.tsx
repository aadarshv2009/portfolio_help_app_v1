import { ChangeColor } from "../shell/PriceChange";
import { formatUSD, formatPercent } from "@/lib/format";

export type HoldingDetail = {
  ticker: string;
  amount: number;
  shares?: number;
  purchaseDate?: string;
  costBasis?: number | null;
  currentValue?: number;
  gain?: { gainAbs: number; gainPct: number } | null;
};

export default function HoldingsTable({ holdings, weights }: { holdings: HoldingDetail[]; weights: Record<string, number> }) {
  const anyGainTracked = holdings.some((h) => h.gain);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs" style={{ color: "var(--text-muted)" }}>
            <th className="pb-2 font-medium">Ticker</th>
            <th className="pb-2 font-medium">Weight</th>
            <th className="pb-2 font-medium">Value</th>
            <th className="pb-2 font-medium">Unrealized gain/loss</th>
          </tr>
        </thead>
        <tbody>
          {holdings.map((h) => (
            <tr key={h.ticker} style={{ borderTop: "1px solid var(--border-hairline)" }}>
              <td className="py-2.5 font-medium">{h.ticker}</td>
              <td className="num py-2.5" style={{ color: "var(--text-secondary)" }}>
                {((weights[h.ticker] ?? 0) * 100).toFixed(1)}%
              </td>
              <td className="num py-2.5">{formatUSD(h.currentValue ?? h.amount)}</td>
              <td className="num py-2.5">
                {h.gain ? (
                  <ChangeColor value={h.gain.gainAbs}>
                    {h.gain.gainAbs >= 0 ? "+" : ""}
                    {formatUSD(h.gain.gainAbs)} ({formatPercent(h.gain.gainPct)})
                  </ChangeColor>
                ) : (
                  <span style={{ color: "var(--text-muted)" }}>Add shares + purchase date</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs" style={{ color: "var(--text-muted)" }}>
        {anyGainTracked
          ? "Gain/loss uses the historical closing price on your purchase date as cost basis. "
          : ""}
        Realized gains aren&apos;t tracked in this version — only current holdings, not sell history.
      </p>
    </div>
  );
}
