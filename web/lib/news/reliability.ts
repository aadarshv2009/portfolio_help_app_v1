/**
 * Static source-reliability heuristic — a reputation lookup, NOT independent fact-checking.
 * Known wire services / major financial outlets score highest; well-known mainstream outlets
 * score well; everything else gets a conservative default. Labeled as a heuristic everywhere
 * it's shown in the UI.
 */
const DOMAIN_SCORES: Record<string, number> = {
  "reuters.com": 95,
  "apnews.com": 95,
  "bloomberg.com": 92,
  "wsj.com": 92,
  "ft.com": 90,
  "cnbc.com": 85,
  "marketwatch.com": 82,
  "nasdaq.com": 80,
  "yahoo.com": 75,
  "finance.yahoo.com": 75,
  "benzinga.com": 70,
  "seekingalpha.com": 70,
  "fool.com": 65,
  "gurufocus.com": 65,
  "insidermonkey.com": 60,
  "9to5mac.com": 65,
  "techcrunch.com": 75,
};

const DEFAULT_SCORE = 50;

function domainOf(urlOrSource: string): string {
  try {
    return new URL(urlOrSource).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return urlOrSource.toLowerCase();
  }
}

export function reliabilityScore(url: string, source: string): number {
  const domain = domainOf(url) || domainOf(source);
  for (const [known, score] of Object.entries(DOMAIN_SCORES)) {
    if (domain === known || domain.endsWith(`.${known}`)) return score;
  }
  return DEFAULT_SCORE;
}
