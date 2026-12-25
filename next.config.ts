import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false, // ne pas annoncer que le site utilise Next.js

  // La Content-Security-Policy est dans src/proxy.ts, car elle change à chaque visite.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default config;
