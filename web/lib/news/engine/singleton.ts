import { runIngestTick } from "./ingest";

const TICK_INTERVAL_MS = 5 * 60_000;

declare global {
  var __newsEngineStarted: boolean | undefined;
}

/** Starts the background ingest loop exactly once per server process (guarded against
 * Turbopack/HMR re-registering it on every file change in dev). */
export function ensureEngineStarted(): void {
  if (globalThis.__newsEngineStarted) return;
  globalThis.__newsEngineStarted = true;

  runIngestTick().catch((e) => console.error("[news-engine] initial tick failed:", e));
  setInterval(() => {
    runIngestTick().catch((e) => console.error("[news-engine] tick failed:", e));
  }, TICK_INTERVAL_MS);
}
