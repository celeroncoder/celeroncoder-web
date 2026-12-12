import { getCollection, type CollectionEntry } from "astro:content";

export type PostImage = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

export type Post = {
  slug: string;
  title: string;
  /** ISO date the post was published. */
  date: string;
  /** ISO date the post last changed. */
  updated?: string;
  /** Short summary for the post list and the Markdown mirror. */
  excerpt: string;
  /** Meta description; falls back to the excerpt. */
  description?: string;
  /** Page title override for search and link previews. */
  seoTitle?: string;
  readTime?: string;
  tags: string[];
  heroImage?: PostImage;
  /** The Markdown body, without the frontmatter. */
  body: string;
};

function toPost({ id, data, body }: CollectionEntry<"posts">): Post {
  return {
    slug: id,
    title: data.title,
    date: data.date.toISOString(),
    updated: data.updated?.toISOString(),
    excerpt: data.excerpt,
    description: data.description,
    seoTitle: data.seoTitle,
    readTime: data.readTime,
    tags: data.tags,
    heroImage: data.heroImage,
    body: (body ?? "").trim(),
  };
}

let posts: Promise<Post[]> | undefined;

/** Every published post in content/posts (drafts left out), newest first (same-day posts by slug). */
export function getPosts(): Promise<Post[]> {
  posts ??= getCollection("posts", ({ data }) => !data.draft).then((entries) =>
    entries
      .map(toPost)
      .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)),
  );
  return posts;
}
