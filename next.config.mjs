/** @type {import('next').NextConfig} */
const nextConfig = {
  // Avoid corrupted webpack filesystem cache manifest issues (e.g. Cannot find module './682.js')
  webpack: (config, { dev }) => {
    if (dev) {
      config.cache = false;
    }
    return config;
  },
};

export default nextConfig;
