import type { NextConfig } from "next";
import withPWA from "next-pwa";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const withPwaConfig = withPWA({
  dest: "public",
  register: true,
  skipWaiting: false,
  cacheOnFrontEndNav: true,
  disable: process.env.NODE_ENV === "development",
} as Parameters<typeof withPWA>[0]);

const nextConfig: NextConfig = {
  output: 'export',
  turbopack: {
    root: projectRoot,
  },
};

export default withPwaConfig(nextConfig);
