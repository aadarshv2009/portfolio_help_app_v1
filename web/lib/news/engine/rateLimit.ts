const DEFAULT_COOLDOWN_MS = 60_000;

const lastCallAt = new Map<string, number>();

/** True if this provider is still cooling down from its last call. */
export function isCoolingDown(providerId: string, cooldownMs = DEFAULT_COOLDOWN_MS): boolean {
  const last = lastCallAt.get(providerId);
  return last != null && Date.now() - last < cooldownMs;
}

export function markCalled(providerId: string): void {
  lastCallAt.set(providerId, Date.now());
}

export function cooldownStatus(): { providerId: string; msSinceLastCall: number }[] {
  return [...lastCallAt.entries()].map(([providerId, last]) => ({ providerId, msSinceLastCall: Date.now() - last }));
}

/** Wraps a fetch-returning function with retries (exponential backoff) on network errors or 429/5xx. */
export async function withRetry<T>(fn: () => Promise<T>, retries = 2, baseDelayMs = 500): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (e) {
      lastError = e;
      const message = e instanceof Error ? e.message : String(e);
      const retriable = /\b(429|5\d\d)\b/.test(message) || /network|fetch failed|ECONNRESET|ETIMEDOUT/i.test(message);
      if (!retriable || attempt === retries) break;
      await new Promise((resolve) => setTimeout(resolve, baseDelayMs * 2 ** attempt));
    }
  }
  throw lastError;
}
