/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Blocks the whole site (including /login and /dashboard) from being
          // framed by another origin — closes a clickjacking gap. Only
          // frame-ancestors is scoped here (not a full CSP), so this can't
          // break scripts/styles/third-party embeds (Zoom, Razorpay, Turnstile).
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        // Files in public/video are kept by browsers for a year, so a changed video must get a
        // new file name (-v3, -v4 ...). The name of the current hero video carries its version.
        source: "/video/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ]
  },
}

export default nextConfig
