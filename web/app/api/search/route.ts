import { NextRequest, NextResponse } from "next/server";
import { searchAssets } from "@/lib/alpaca";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  if (q.trim().length === 0) {
    return NextResponse.json({ results: [] });
  }
  try {
    const results = await searchAssets(q);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "Search is temporarily unavailable." }, { status: 502 });
  }
}
