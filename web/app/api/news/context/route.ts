import { NextRequest, NextResponse } from "next/server";
import { setPortfolioContext } from "@/lib/news/repo";

export async function POST(req: NextRequest) {
  let body: { tickers?: string[]; sectors?: Record<string, string> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const tickers = (body.tickers ?? []).map((t) => String(t).trim().toUpperCase()).filter(Boolean);
  const sectors = body.sectors ?? {};

  const context = setPortfolioContext(tickers, sectors);
  return NextResponse.json(context);
}
