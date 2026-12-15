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
  // the two mowers share one page now
  redirects: async () => [
    { source: "/:lang/products/tractors-machinery/claas-disco-3600", destination: "/:lang/products/tractors-machinery/claas-disco-9300", permanent: true },
    { source: "/:lang/products/irrigation/western-icontrol-remote", destination: "/:lang/products/irrigation/western-icontrol-standard", permanent: true },
  ],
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
