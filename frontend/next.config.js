/** @type {import('next').NextConfig} */
const { PHASE_DEVELOPMENT_SERVER } = require('next/constants');

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: [
        {key:'X-Content-Type-Options',value:'nosniff'},
        {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
        {key:'X-Frame-Options',value:'SAMEORIGIN'},
      ] },
      ...['/studio/:path*','/my-projects/:path*','/api/:path*'].map(source=>({
        source, headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}],
      })),
    ];
  },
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
    qualities: [75, 95],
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
