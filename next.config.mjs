/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'picsum.photos' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },
  experimental: {
    // Server Actions are GA in Next 14 but we keep the option explicit
    serverActions: { bodySizeLimit: '2mb' },
  },
};

export default nextConfig;
