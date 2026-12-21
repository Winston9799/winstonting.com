import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // output: "export" removed — Vercel runs Next.js natively (better perf + future API routes)
  experimental: {
    // Put the site's CSS (about 8 KB compressed) straight into the HTML, so
    // the browser doesn't wait for a second request before it can draw the
    // page (Lighthouse: "Avoid chaining critical requests").
    inlineCss: true,
  },
};

export default nextConfig;
