import type { CollectionConfig } from "payload";
import { revalidateAllPages } from "@/lib/revalidate";

export const Media: CollectionConfig = {
  slug: "media",
  upload: {
    staticDir: "public/media",
    mimeTypes: ["image/*"],
    imageSizes: [
      {
        name: "thumbnail",
        width: 400,
        height: 300,
        position: "centre",
      },
      {
        name: "card",
        width: 768,
        height: 432,
        position: "centre",
      },
      {
        name: "hero",
        width: 1200,
        height: 630,
        position: "centre",
      },
    ],
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (data && !data.alt) {
          const filename = data.filename || req?.file?.name;
          if (filename) {
            data.alt = filename.replace(/\.[^.]+$/, "");
          }
        }
        return data;
      },
    ],
    afterChange: [
      ({ doc }) => {
        revalidateAllPages();
        return doc;
      },
    ],
    afterDelete: [() => revalidateAllPages()],
  },
  fields: [
    {
      name: "alt",
      type: "text",
    },
  ],
};
