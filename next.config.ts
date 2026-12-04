import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Authentication and catalog data are request-dependent, so this app uses
  // classic dynamic rendering instead of Cache Components.
  cacheComponents: false,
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
