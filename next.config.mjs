/** @type {import('next').NextConfig} */
const nextConfig = {
  // Loaded by Node directly; its HTTP client doesn't survive bundling.
  serverExternalPackages: ['@vercel/blob'],
  // The browser that takes screenshots on Vercel. The build can't tell by itself that the route needs these files.
  outputFileTracingIncludes: { '/admin/website': ['./node_modules/@sparticuz/chromium/bin/*'] },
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
        // An uploaded image may not run or load anything, not even when it's opened on its own.
        // It's set here because Next.js drops a route's own header when a rule above sets the same one.
        source: '/media/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "default-src 'none'; sandbox; frame-ancestors 'self'" },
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
