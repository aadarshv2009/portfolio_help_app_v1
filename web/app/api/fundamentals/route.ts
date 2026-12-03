import { NextRequest, NextResponse } from "next/server";
import { fetchFundamentals } from "@/lib/fundamentals";

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get("symbol")?.trim().toUpperCase();
  if (!symbol) {
    return NextResponse.json({ error: "Provide a symbol." }, { status: 400 });
  }
  const fundamentals = await fetchFundamentals(symbol);
  return NextResponse.json({ symbol, fundamentals, source: "yahoo-finance" });
}
