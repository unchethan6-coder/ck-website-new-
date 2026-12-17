import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const cmsHostname = (() => {
  try {
    return new URL(process.env.STRAPI_BASE_URL ?? "https://cms.fundedproptraders.com").hostname;
  } catch {
    return "cms.fundedproptraders.com";
  }
})();

// Security headers applied to every response.
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // Standalone output is for the Docker/Coolify deployment; Vercel builds its own bundle.
  output: process.env.VERCEL ? undefined : "standalone",
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Spin wheel artwork and fonts are content-named, so they never change in place.
      { source: "/spinwheel/assets/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
  async rewrites() {
    return {
      // The Christmas spin wheel is a standalone page (public/spinwheel/index.html),
      // served at /{locale}/spinwheel like the rest of the site.
      beforeFiles: [{ source: "/:locale(en|es|pt|ar|de|fr|hi)/spinwheel", destination: "/spinwheel/index.html" }],
    };
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: cmsHostname },
    ],
  },
};

export default withNextIntl(nextConfig);
