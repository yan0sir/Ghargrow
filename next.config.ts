import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // stock photos on the About page come from Unsplash
  images: { remotePatterns: [
    { protocol: "https", hostname: "images.unsplash.com" },
    // CLAAS product photos
    { protocol: "https", hostname: "www.claas.com", pathname: "/caas/v1/media/**" },
  ] },
  partialPrefetching: false,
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
