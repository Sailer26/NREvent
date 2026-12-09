import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Immagine Docker minimale (vedi Dockerfile).
  output: "standalone",
  cacheComponents: true,
  // pdfkit legge i propri font (.afm) da disco: va lasciato fuori dal bundle.
  serverExternalPackages: ["pdfkit", "swissqrbill"],
  partialPrefetching: true,
  async redirects() {
    return [{ source: "/admin", destination: "/admin/dashboard", permanent: false }];
  },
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
