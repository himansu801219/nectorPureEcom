import type { NextConfig } from "next";
// Security headers live in one shared file so public/_headers (Cloudflare) can't drift from them.
import { securityHeaders } from "./security-headers.mjs";

const isDev = process.env.NODE_ENV !== "production";

// "https://nectarpurelifestyle.com" → "nectarpurelifestyle.com". Used to send www. visitors to the main address.
const siteHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "").host.replace(/^www\./, "");
  } catch {
    return "";
  }
})();

const nextConfig: NextConfig = {
  devIndicators: false,
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false, // never publish source maps
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    deviceSizes: [360, 414, 640, 768, 1024, 1280, 1536, 1920],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders(isDev) },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }] },
      // Admin panel: never cached, never indexed by search engines.
      {
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },      {
        source: "/product/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }],
      },
    ];
  },
  async redirects() {
    if (!siteHost || siteHost.startsWith("localhost")) return [];
    // www.nectarpurelifestyle.com/anything → https://nectarpurelifestyle.com/anything (permanent).
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: `www.${siteHost}` }],
        destination: `https://${siteHost}/:path*`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
