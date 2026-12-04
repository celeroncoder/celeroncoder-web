import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "github.com" }],
  },
  async rewrites() {
    const faroUrl = process.env.NEXT_PUBLIC_FARO_URL;
    return faroUrl ? [{ source: "/_o", destination: faroUrl }] : [];
  },
};

export default withPayload(nextConfig);
