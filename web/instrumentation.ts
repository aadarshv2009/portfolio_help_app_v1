export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureEngineStarted } = await import("./lib/news/engine/singleton");
    ensureEngineStarted();
  }
}
