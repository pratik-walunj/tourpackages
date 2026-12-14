import type { NextConfig } from "next";

// Static CSP: pages are statically generated, so per-request nonces are not possible.
// 'unsafe-eval' is needed by the dev server only.
const dev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://checkout.razorpay.com https://www.googletagmanager.com https://connect.facebook.net https://www.clarity.ms https://*.clarity.ms`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${dev ? " ws:" : ""} https://*.razorpay.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.facebook.com https://*.clarity.ms`,
  "frame-src https://api.razorpay.com https://checkout.razorpay.com https://www.googletagmanager.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// Vercel gives the project's address. An address set by hand wins.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_SITE_URL: siteUrl },
  // Files read at run time by preview mode (src/lib/preview.ts)
  outputFileTracingIncludes: { "/**": ["./prisma/preview.tar.gz", "./node_modules/@electric-sql/pglite/dist/*.{wasm,data}"] },
  // Cache Components is off on purpose: SEO routes must return real 404/308 status codes,
  // which a pre-sent streaming shell cannot do. See PROJECT_ARCHITECTURE.md.
  distDir: process.env.NEXT_DIST_DIR || ".next", // a second folder lets browser tests build beside the dev server
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75],
    deviceSizes: [360, 480, 640, 828, 1080, 1280, 1920],
    minimumCacheTTL: 2678400,
  },
  serverExternalPackages: ["@react-pdf/renderer", "pg", "sharp", "@electric-sql/pglite", "pglite-prisma-adapter"],
  experimental: { serverActions: { bodySizeLimit: "9mb" } }, // admin image uploads
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://checkout.razorpay.com\")" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      ...["/admin/:path*", "/account/:path*", "/booking/:path*", "/quotation/:path*", "/api/:path*"].map((source) => ({
        source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
    ];
  },
};

export default nextConfig;
