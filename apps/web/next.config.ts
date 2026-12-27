import type { NextConfig } from "next";
export default {
  transpilePackages: [
    "@short-news/contracts",
    "@short-news/api-client",
    "@short-news/i18n",
  ],
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
} satisfies NextConfig;
