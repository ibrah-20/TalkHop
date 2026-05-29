import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: [
    'rozgw-129-222-147-89.run.pinggy-free.link',
    '192.168.9.101:4000',
    '192.168.9.101',
    'localhost:4000'
  ],
};

export default nextConfig;
