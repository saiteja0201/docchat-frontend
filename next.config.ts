import type { NextConfig } from "next";

// The browser only ever talks to the web origin; /api/* is proxied to Express.
// This keeps the session cookie same-origin (no CORS, no third-party cookie issues).
const config: NextConfig = {
  output: "standalone",
  // Next's proxy silently truncates request bodies at 10 MB, which breaks large PDF
  // uploads. The API enforces the real limit (MAX_UPLOAD_MB); this just has to be higher.
  experimental: { middlewareClientMaxBodySize: "30mb" },
  async rewrites() {
    // Read at build time (see frontend/Dockerfile ARG API_URL); in `next dev` it is read at startup.
    const api = process.env.API_URL ?? "http://localhost:4000";
    return [{ source: "/api/:path*", destination: `${api}/:path*` }];
  },
};

export default config;
