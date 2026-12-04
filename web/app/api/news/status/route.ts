import { NextResponse } from "next/server";
import { newsProviderStatuses } from "@/lib/news/providers";

export async function GET() {
  return NextResponse.json({ providers: newsProviderStatuses() });
}
