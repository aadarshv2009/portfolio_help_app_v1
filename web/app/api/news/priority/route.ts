import { NextRequest, NextResponse } from "next/server";
import { getPriorityArticles } from "@/lib/news/repo";

export async function GET(req: NextRequest) {
  const limitParam = Number(req.nextUrl.searchParams.get("limit"));
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 50) : 10;
  const articles = getPriorityArticles(limit);
  return NextResponse.json({ articles });
}
