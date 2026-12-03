import { NextRequest, NextResponse } from "next/server";
import { getBarsRaw } from "@/lib/alpaca";
import { rangeToParams, CHART_RANGES, type ChartRange } from "@/lib/ranges";

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get("symbol")?.trim().toUpperCase();
  const range = (req.nextUrl.searchParams.get("range") ?? "1Y") as ChartRange;

  if (!symbol) {
    return NextResponse.json({ error: "Provide a symbol." }, { status: 400 });
  }
  if (!CHART_RANGES.includes(range)) {
    return NextResponse.json({ error: `Invalid range. Use one of: ${CHART_RANGES.join(", ")}` }, { status: 400 });
  }

  const { start, timeframe } = rangeToParams(range);

  try {
    const bars = await getBarsRaw([symbol], start, timeframe);
    const series = bars[symbol] ?? [];
    return NextResponse.json({
      symbol,
      range,
      timeframe,
      bars: series,
      source: timeframe === "1Day" ? "alpaca-historical" : "alpaca-intraday-iex",
      fetchedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: `Couldn't fetch price history for ${symbol}.` }, { status: 502 });
  }
}
