export default function CorrelationMatrix({ tickers, values }: { tickers: string[]; values: number[][] }) {
  function cellColor(v: number) {
    if (v >= 0.999) return "var(--bg-surface-raised)";
    const intensity = Math.min(Math.abs(v), 1);
    const base = v >= 0 ? "228, 84, 76" : "22, 199, 132"; // high positive correlation = risk (red), negative = diversifying (green)
    return `rgba(${base}, ${0.08 + intensity * 0.3})`;
  }

  return (
    <div className="overflow-x-auto">
      <table className="text-xs">
        <thead>
          <tr>
            <th className="p-1.5" />
            {tickers.map((t) => (
              <th key={t} className="p-1.5 font-medium" style={{ color: "var(--text-muted)" }}>
                {t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tickers.map((rowTicker, i) => (
            <tr key={rowTicker}>
              <td className="p-1.5 pr-3 font-medium" style={{ color: "var(--text-muted)" }}>
                {rowTicker}
              </td>
              {tickers.map((colTicker, j) => (
                <td key={colTicker} className="num p-1.5 text-center" style={{ background: cellColor(values[i][j]), minWidth: 44 }}>
                  {values[i][j].toFixed(2)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[11px]" style={{ color: "var(--text-muted)" }}>
        Closer to +1 means the two holdings tend to move together (less diversifying); closer to -1 or 0 means they
        tend to offset each other.
      </p>
    </div>
  );
}
