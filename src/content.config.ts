import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const text = z.string().refine((value) => value.trim().length > 0, "must be a non-empty string");

// Empty strings in optional text fields count as unset.
const optionalText = z
  .union([z.string(), z.number()])
  .optional()
  .transform((value) => (value == null || !String(value).trim() ? undefined : String(value)));

const posts = defineCollection({
  // The entry id is the frontmatter `slug` (the file name when it's missing).
  loader: glob({ pattern: "*.md", base: "./content/posts" }),
  schema: z.object({
    title: text,
    slug: text.optional(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    excerpt: text,
    description: optionalText,
    seoTitle: optionalText,
    readTime: optionalText,
    tags: z.array(z.coerce.string()).default([]),
    heroImage: z
      .object({
        src: text,
        alt: z.string().default(""),
        width: z.number().optional(),
        height: z.number().optional(),
      })
      .optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
