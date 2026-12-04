import { NextResponse } from "next/server";
import { runIngestTick } from "@/lib/news/engine/ingest";

/** Manually trigger one ingest tick — same logic the background interval runs on a schedule.
 * Useful for testing/debugging; safe to call anytime (idempotent per-article). */
export async function POST() {
  const stats = await runIngestTick();
  return NextResponse.json(stats);
}
