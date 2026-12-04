import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

// Only this project's Blob store may go through the image optimizer. Same parse as
// @payloadcms/storage-vercel-blob: vercel_blob_rw_<storeId>_<secret>.
const blobStoreId = process.env.BLOB_READ_WRITE_TOKEN?.match(
  /^vercel_blob_rw_([a-z\d]+)_[a-z\d]+$/i,
)?.[1]?.toLowerCase();

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "github.com" },
      ...(blobStoreId
        ? [
            {
              protocol: "https" as const,
              hostname: `${blobStoreId}.public.blob.vercel-storage.com`,
            },
          ]
        : []),
    ],
  },
};

export default withPayload(nextConfig);
