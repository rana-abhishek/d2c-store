import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Product photos go up through the product form (limit 4 MB, checked again on the server).
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
};

export default nextConfig;
