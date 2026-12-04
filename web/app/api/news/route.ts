import { NextRequest, NextResponse } from "next/server";
import { getAggregatedNews } from "@/lib/news/aggregate";

export async function GET(req: NextRequest) {
  const symbolsParam = req.nextUrl.searchParams.get("symbols") ?? "";
  const limitParam = Number(req.nextUrl.searchParams.get("limit"));
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 50) : 10;
  const tickers = symbolsParam
    .split(",")
    .map((t) => t.trim().toUpperCase())
    .filter(Boolean);

  try {
    const news = await getAggregatedNews(tickers, limit);
    return NextResponse.json({ news, fetchedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json({ error: "Couldn't fetch news." }, { status: 502 });
  }
}
