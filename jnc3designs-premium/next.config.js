
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  allowedDevOrigins: [
    "localhost",
    "localhost:3000",
    "*.app.github.dev",
  ],

  experimental: {
    serverActions: {
      allowedOrigins: [
        "localhost",
        "localhost:3000",
        "127.0.0.1",
        "127.0.0.1:3000",
        "*.app.github.dev",
      ],
    },
  },

  // Forge #124 — Temporarily suspend public JNC3 Supply.
  // Storefront code and inventory data remain intact.
  // Remove this redirect when JNC3 Supply reopens.
  async redirects() {
    return [
      {
        source: "/supply/:path*",
        destination: "/",
        permanent: false,
      },
    ];
  },
};

module.exports = nextConfig;
