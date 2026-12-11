/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['three'],
  // The digital twin's sheets and tables now live on the installation page; the LED page is gone.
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
