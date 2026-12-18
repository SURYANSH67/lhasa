/** @type {import('next').NextConfig} */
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
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
};

module.exports = nextConfig;
