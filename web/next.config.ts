import type { NextConfig } from "next";

// PREVIEW_EXPORT=1 builds a static copy of the design pages for review links.
const preview = process.env.PREVIEW_EXPORT === "1";

const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"], unoptimized: preview },
  ...(preview ? { output: "export" as const, trailingSlash: true } : {}),
};

export default nextConfig;
