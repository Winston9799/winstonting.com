import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // output: "export" removed — Vercel runs Next.js natively (better perf + future API routes)
  // CSS stays a separate file (inlining it into every page tested ~3 points
  // slower on mobile Lighthouse, despite removing the HTML -> CSS chain).
};

export default nextConfig;
