import type { NextConfig } from "next";

// Sent on every response. These are framework-agnostic hardening headers that
// don't depend on per-page nonces, so they're safe to apply globally.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // HSTS is honoured only over HTTPS, so it's a no-op on localhost http.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// Clickjacking protection for the authenticated admin surfaces only. We do NOT
// set frame-ancestors on public pages so the Sanity Studio Presentation tool can
// still iframe them. A full site-wide script-src CSP should be rolled out
// separately (report-only first) since Sanity Studio needs 'unsafe-eval'.
const frameProtection = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["isomorphic-dompurify", "jsdom"],
  // The desktop preview may open the dev server through either hostname.
  // Allow both so Next.js can load its development runtime and HMR client.
  allowedDevOrigins: ["localhost", "127.0.0.1"],
  // Don't advertise the framework/version in responses.
  poweredByHeader: false,
  // Multiple root layouts ((ar), (en), (admin)) need the global 404 convention.
  experimental: { globalNotFound: true },
  async redirects() {
    return [
      // The public root is the English site; the Arabic tree is reachable at "/ar".
      { source: "/", destination: "/en", permanent: false },
      // Legacy "/ar/<admin|studio|api|en>" must not be rewritten onto the root tree.
      { source: "/ar/:prefix(admin|studio|api|en)", destination: "/:prefix", permanent: true },
      { source: "/ar/:prefix(admin|studio|api|en)/:rest*", destination: "/:prefix/:rest*", permanent: true },
    ];
  },
  async rewrites() {
    return [
      // Arabic compatibility URLs: "/ar" and "/ar/*" serve the root (Arabic) tree.
      { source: "/ar", destination: "/" },
      // Protected prefixes are excluded here as well, so the proxy matcher stays the single gate.
      { source: "/ar/:path((?!(?:admin|studio|api|en)(?:/|$)).*)", destination: "/:path" },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The test site must never appear in search results as a copy of the live site.
      // Matched by address, so the live site is not affected on any branch.
      {
        source: "/:path*",
        has: [{ type: "host", value: "test.swissblue.sa" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      { source: "/admin", headers: frameProtection },
      { source: "/admin/:path*", headers: frameProtection },
      { source: "/studio", headers: frameProtection },
      { source: "/studio/:path*", headers: frameProtection },
    ];
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "watandesigns.sa",
        pathname: "/wp-content/uploads/**",
      },
      {
        protocol: "https",
        hostname: "jvl.kfw.mybluehost.me",
        pathname: "/website_5934159e/wp-content/uploads/**",
      },
      {
        protocol: "https",
        hostname: "swissbluehotels.com",
        pathname: "/wp-content/uploads/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
        pathname: "/wikipedia/commons/**",
      },
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: "/images/**",
      },
    ],
  },
};

export default nextConfig;
