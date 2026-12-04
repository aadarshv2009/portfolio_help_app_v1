import { NextRequest, NextResponse } from "next/server";
import { searchArchive } from "@/lib/news/repo";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? undefined;
  const symbol = req.nextUrl.searchParams.get("symbol") ?? undefined;
  const limitParam = Number(req.nextUrl.searchParams.get("limit"));
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 100) : 20;
  const offsetParam = Number(req.nextUrl.searchParams.get("offset"));
  const offset = Number.isFinite(offsetParam) && offsetParam >= 0 ? offsetParam : 0;

  const result = searchArchive({ q, symbol, limit, offset });
  return NextResponse.json(result);
}
