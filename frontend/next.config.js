/** @type {import('next').NextConfig} */
const { PHASE_DEVELOPMENT_SERVER } = require('next/constants');

const nextConfig = {
  async rewrites() { return [{ source: "/api/floorplans/:path*", destination: (process.env.FLOORPLAN_API || "http://127.0.0.1:8000") + "/api/floorplans/:path*" }]; },
  async redirects() {
    return [
      {
        source: '/index.html',
        destination: '/',
        permanent: false,
      },
    ];
  },
  images: {
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
};

module.exports = (phase) => ({
  ...nextConfig,
  // Keep development assets separate from production builds.
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
});
