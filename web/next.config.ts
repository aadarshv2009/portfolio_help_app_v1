import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* This app is fully dynamic and personalized (localStorage-driven portfolio/watchlist,
     live market data) — static prerendering has no value here, so the experimental
     Cache Components / PPR prerendering is left off rather than threading Suspense
     boundaries through every page for no benefit. */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
