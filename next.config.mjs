/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Loaded by Node directly; its HTTP client doesn't survive bundling.
    serverComponentsExternalPackages: ['@vercel/blob'],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // The dashboard previews the site in a frame of its own; nobody else may.
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
        ],
      },
      {
        source: '/admin/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
};

export default nextConfig;
