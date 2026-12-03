import type { Timeframe } from "./alpaca";

export type ChartRange = "1D" | "1W" | "1M" | "3M" | "6M" | "1Y" | "5Y" | "MAX";

export const CHART_RANGES: ChartRange[] = ["1D", "1W", "1M", "3M", "6M", "1Y", "5Y", "MAX"];

export function rangeToParams(range: ChartRange): { start: Date; timeframe: Timeframe } {
  const start = new Date();
  switch (range) {
    case "1D":
      start.setDate(start.getDate() - 1);
      return { start, timeframe: "1Min" };
    case "1W":
      start.setDate(start.getDate() - 7);
      return { start, timeframe: "15Min" };
    case "1M":
      start.setDate(start.getDate() - 30);
      return { start, timeframe: "1Hour" };
    case "3M":
      start.setDate(start.getDate() - 90);
      return { start, timeframe: "1Day" };
    case "6M":
      start.setDate(start.getDate() - 180);
      return { start, timeframe: "1Day" };
    case "1Y":
      start.setFullYear(start.getFullYear() - 1);
      return { start, timeframe: "1Day" };
    case "5Y":
      start.setFullYear(start.getFullYear() - 5);
      return { start, timeframe: "1Day" };
    case "MAX":
      start.setFullYear(start.getFullYear() - 25);
      return { start, timeframe: "1Day" };
  }
}
