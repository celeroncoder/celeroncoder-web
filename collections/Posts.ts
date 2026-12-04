import { revalidatePath } from "next/cache";
import type { CollectionConfig } from "payload";
import type { Post } from "@/payload-types";

// Rebuild the static pages that show this post.
function revalidatePost(...posts: (Pick<Post, "slug"> | null | undefined)[]) {
  try {
    revalidatePath("/");
    revalidatePath("/blog");
    for (const post of posts) {
      if (post?.slug) revalidatePath(`/blog/${post.slug}`);
    }
  } catch (error) {
    // Outside a Next.js request (e.g. a Payload CLI script) there's nothing to revalidate.
    console.warn("Skipped page revalidation:", error);
  }
}

export const Posts: CollectionConfig = {
  slug: "posts",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "publishedAt", "updatedAt"],
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      type: "text",
      unique: true,
      index: true,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "excerpt",
      type: "textarea",
      required: true,
      maxLength: 300,
      admin: {
        description: "Short summary shown on the blog listing page.",
      },
    },
    {
      name: "content",
      type: "richText",
      required: true,
    },
    {
      name: "heroImage",
      type: "upload",
      relationTo: "media",
    },
    {
      name: "tags",
      type: "relationship",
      relationTo: "tags",
      hasMany: true,
    },
    {
      name: "readTime",
      type: "text",
      admin: {
        position: "sidebar",
        description: 'e.g. "5 min"',
      },
    },
    {
      name: "publishedAt",
      type: "date",
      required: true,
      admin: {
        position: "sidebar",
        date: {
          pickerAppearance: "dayOnly",
          displayFormat: "MMM d, yyyy",
        },
      },
    },
    {
      name: "meta",
      type: "group",
      fields: [
        {
          name: "title",
          type: "text",
          admin: {
            description: "Override the page title for SEO.",
          },
        },
        {
          name: "description",
          type: "textarea",
          admin: {
            description: "Override the excerpt for the meta description tag.",
          },
        },
      ],
    },
  ],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && data.title && !data.slug) {
          data.slug = data.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "");
        }
        return data;
      },
    ],
    afterChange: [
      ({ doc, previousDoc }) => {
        revalidatePost(doc, previousDoc);
        return doc;
      },
    ],
    afterDelete: [({ doc }) => revalidatePost(doc)],
  },
};
