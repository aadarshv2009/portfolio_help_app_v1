export type NewsItem = {
  id: string;
  headline: string;
  summary: string;
  source: string;
  url: string;
  createdAt: string;
  symbols: string[];
  /** Which API surfaced this article — for transparency, not shown prominently in the UI. */
  provider: string;
};
