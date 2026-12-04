import { NextResponse } from "next/server";
import { getLatestEngineRuns, getPortfolioContext } from "@/lib/news/repo";
import { cooldownStatus } from "@/lib/news/engine/rateLimit";

export async function GET() {
  const runs = getLatestEngineRuns(5);
  const context = getPortfolioContext();
  return NextResponse.json({
    runs,
    providerCooldowns: cooldownStatus(),
    portfolioContext: context ? { tickers: context.tickers, updatedAt: context.updatedAt } : null,
  });
}
