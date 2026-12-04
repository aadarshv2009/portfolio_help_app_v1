export type NewsProviderId = "alpaca" | "marketaux" | "finnhub" | "currents" | "gdelt" | "rss";

export type NewsProviderStatus = { id: NewsProviderId; label: string; configured: boolean };

export function newsProviderStatuses(): NewsProviderStatus[] {
  return [
    { id: "alpaca", label: "Alpaca News", configured: Boolean(process.env.ALPACA_API_KEY_ID && process.env.ALPACA_API_SECRET_KEY) },
    { id: "marketaux", label: "Marketaux", configured: Boolean(process.env.MARKETAUX_API_KEY) },
    { id: "finnhub", label: "Finnhub", configured: Boolean(process.env.FINNHUB_API_KEY) },
    { id: "currents", label: "Currents API", configured: Boolean(process.env.CURRENTS_API_KEY) },
    { id: "gdelt", label: "GDELT (no key needed)", configured: true },
    { id: "rss", label: "Public RSS feeds (no key needed)", configured: true },
  ];
}
