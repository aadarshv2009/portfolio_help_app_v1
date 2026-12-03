"use client";

import { useCallback, useEffect, useState } from "react";

export type PortfolioHolding = {
  ticker: string;
  amount: number;
  shares?: number;
  purchaseDate?: string;
};

const WATCHLIST_KEY = "pc:watchlist";
const PORTFOLIO_KEY = "pc:portfolio";
const SIDEBAR_KEY = "pc:sidebarCollapsed";
const THEME_KEY = "pc:theme";

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage unavailable (private mode, etc.) — fail silently, state stays in-memory
  }
}

function useLocalStorageState<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(fallback);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setValue(readJSON(key, fallback));
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? (next as (prev: T) => T)(prev) : next;
        writeJSON(key, resolved);
        return resolved;
      });
    },
    [key]
  );

  return [value, update, hydrated] as const;
}

export function useWatchlist() {
  const [tickers, setTickers, hydrated] = useLocalStorageState<string[]>(WATCHLIST_KEY, []);

  const add = useCallback(
    (ticker: string) => {
      const t = ticker.trim().toUpperCase();
      if (!t) return;
      setTickers((prev) => (prev.includes(t) ? prev : [...prev, t]));
    },
    [setTickers]
  );

  const remove = useCallback(
    (ticker: string) => {
      setTickers((prev) => prev.filter((t) => t !== ticker));
    },
    [setTickers]
  );

  return { tickers, add, remove, hydrated };
}

export function usePortfolioHoldings() {
  const [holdings, setHoldings, hydrated] = useLocalStorageState<PortfolioHolding[]>(PORTFOLIO_KEY, []);

  const setAll = useCallback(
    (next: PortfolioHolding[]) => {
      setHoldings(next);
    },
    [setHoldings]
  );

  const clear = useCallback(() => setHoldings([]), [setHoldings]);

  return { holdings, setAll, clear, hydrated };
}

export function useSidebarCollapsed() {
  const [collapsed, setCollapsed, hydrated] = useLocalStorageState<boolean>(SIDEBAR_KEY, false);
  return { collapsed, setCollapsed, hydrated };
}

export type ThemePreference = "dark" | "light";

export function useThemePreference() {
  const [theme, setThemeState] = useState<ThemePreference>("dark");

  useEffect(() => {
    const stored = readJSON<ThemePreference | null>(THEME_KEY, null);
    if (stored) {
      setThemeState(stored);
      document.documentElement.setAttribute("data-theme", stored);
    }
  }, []);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    writeJSON(THEME_KEY, next);
    document.documentElement.setAttribute("data-theme", next);
  }, []);

  return { theme, setTheme };
}

export function clearAllLocalData() {
  try {
    window.localStorage.removeItem(WATCHLIST_KEY);
    window.localStorage.removeItem(PORTFOLIO_KEY);
  } catch {
    // ignore
  }
}
