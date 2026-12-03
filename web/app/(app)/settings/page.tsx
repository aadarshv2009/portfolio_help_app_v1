"use client";

import { useEffect, useState } from "react";
import Panel from "../../components/shell/Panel";
import { useThemePreference, clearAllLocalData } from "@/lib/clientStore";
import { TrashIcon } from "../../components/shell/icons";

export default function SettingsPage() {
  const { theme, setTheme } = useThemePreference();
  const [status, setStatus] = useState<{ configured: boolean; keyIdSuffix: string | null } | null>(null);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-lg font-semibold">Settings</h1>

      <Panel title="Appearance">
        <div className="flex gap-2">
          {(["dark", "light"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className="rounded-md px-3 py-1.5 text-sm font-medium capitalize"
              style={{
                background: theme === t ? "var(--accent-wash)" : "var(--bg-surface-raised)",
                color: theme === t ? "var(--accent)" : "var(--text-secondary)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="Market data connection">
        {status == null ? (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Checking…
          </p>
        ) : status.configured ? (
          <p className="text-sm">
            <span style={{ color: "var(--gain)" }}>● Connected</span> — Alpaca key ID ending in{" "}
            <span className="num">…{status.keyIdSuffix}</span>
          </p>
        ) : (
          <p className="text-sm" style={{ color: "var(--loss)" }}>
            Not configured — set ALPACA_API_KEY_ID and ALPACA_API_SECRET_KEY on the server.
          </p>
        )}
      </Panel>

      <Panel title="Data sources">
        <ul className="space-y-2 text-sm" style={{ color: "var(--text-secondary)" }}>
          <li>• Live prices &amp; historical bars — Alpaca Market Data API (IEX real-time feed).</li>
          <li>• News — Alpaca News API.</li>
          <li>• Market cap, P/E, 52-week range, beta, company overview — Yahoo Finance (no key required).</li>
          <li>• Index tiles (S&amp;P 500, Nasdaq, Dow, Russell 2000) use ETF proxies (SPY/QQQ/DIA/IWM), not the literal index value.</li>
          <li>• Not available in this version: realized gains/sell history, a whole-market screener, and earnings estimates.</li>
        </ul>
      </Panel>

      <Panel title="Local data">
        <p className="mb-3 text-sm" style={{ color: "var(--text-secondary)" }}>
          Your portfolio and watchlist are stored only in this browser (no account, no server database).
        </p>
        <button
          onClick={() => {
            clearAllLocalData();
            setCleared(true);
            setTimeout(() => window.location.reload(), 600);
          }}
          className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium"
          style={{ background: "var(--loss-wash)", color: "var(--loss)" }}
        >
          <TrashIcon className="h-3.5 w-3.5" />
          {cleared ? "Cleared — reloading…" : "Clear portfolio & watchlist"}
        </button>
      </Panel>
    </div>
  );
}
