/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // A second build folder, so a check build does not disturb a running copy of the site.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  transpilePackages: ['three'],
  // Resized pictures go out as AVIF where the browser takes it, else WebP; a resized copy is kept for a month.
  images: { formats: ['image/avif', 'image/webp'], minimumCacheTTL: 2592000 },
  // The digital twin's sheets and tables now live on the installation page; the LED page is gone.
  // Pictures in /public/images: a returning visitor's browser reuses its copy for a day without asking,
  // and after that shows the copy at once while it checks for a newer one.
  async headers() {
    return [{ source: '/images/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=2592000' }] }];
  },
  async redirects() {
    return [
      { source: '/twin', destination: '/installation#drawings', permanent: false },
      { source: '/led-twin', destination: '/installation', permanent: false },
      // The schematics page is now the installation page.
      { source: '/schematics', destination: '/installation', permanent: true },
      // The fellowship application has its own address, off the Observatory.
      { source: '/observatory/las', destination: '/las', permanent: true },
      // The standing calendar left the Observatory for its own address.
      { source: '/observatory/v2', destination: '/standing-calendar', permanent: true },
    ];
  },
}

module.exports = nextConfig
