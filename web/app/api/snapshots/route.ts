import { NextRequest, NextResponse } from "next/server";
import { getSnapshots } from "@/lib/alpaca";

export async function GET(req: NextRequest) {
  const symbolsParam = req.nextUrl.searchParams.get("symbols") ?? "";
  const tickers = symbolsParam
    .split(",")
    .map((t) => t.trim().toUpperCase())
    .filter(Boolean);

  if (tickers.length === 0) {
    return NextResponse.json({ error: "Provide at least one symbol." }, { status: 400 });
  }

  try {
    const snapshots = await getSnapshots(tickers);
    return NextResponse.json({ snapshots, fetchedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json({ error: "Couldn't fetch live market data." }, { status: 502 });
  }
}
