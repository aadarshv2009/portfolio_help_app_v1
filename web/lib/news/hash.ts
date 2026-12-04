import { createHash } from "node:crypto";

export function hashOf(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

export function portfolioSnapshotHash(tickers: string[], sectors: Record<string, string>): string {
  const sortedTickers = [...tickers].sort();
  const sectorPairs = sortedTickers.map((t) => `${t}:${sectors[t] ?? "Unknown"}`);
  return hashOf(sortedTickers.join(",") + "|" + sectorPairs.join(","));
}

export function articleId(url: string): string {
  try {
    const u = new URL(url);
    return hashOf(`${u.hostname.replace(/^www\./, "")}${u.pathname}`.replace(/\/$/, "").toLowerCase());
  } catch {
    return hashOf(url.toLowerCase());
  }
}
