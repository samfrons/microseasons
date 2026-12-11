/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['three'],
  // The digital twin's sheets and tables now live on the schematics page; the LED page is gone.
  async redirects() {
    return [
      { source: '/twin', destination: '/schematics#drawings', permanent: false },
      { source: '/led-twin', destination: '/schematics', permanent: false },
    ];
  },
}

module.exports = nextConfig
