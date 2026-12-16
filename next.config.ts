import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Authentication and catalog data are request-dependent, so this app uses
  // classic dynamic rendering instead of Cache Components.
  cacheComponents: false,
  outputFileTracingIncludes: {
    "/*": ["./private/users.json"],
  },
  allowedDevOrigins: ["10.1.6.1"],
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
