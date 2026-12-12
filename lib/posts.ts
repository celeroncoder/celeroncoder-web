import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { parse } from "yaml";

const POSTS_DIR = path.join(process.cwd(), "content/posts");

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
  draft: boolean;
  /** The Markdown body, without the frontmatter. */
  body: string;
};

function text(value: unknown, field: string, file: string): string {
  if (typeof value === "string" && value.trim()) return value;
  throw new Error(`${file}: "${field}" must be a non-empty string.`);
}

function optionalText(value: unknown): string | undefined {
  if (typeof value === "number") return String(value);
  return typeof value === "string" && value.trim() ? value : undefined;
}

function isoDate(value: unknown, field: string, file: string): string {
  const date = value instanceof Date ? value : new Date(text(value, field, file));
  if (Number.isNaN(date.getTime())) throw new Error(`${file}: "${field}" is not a date.`);
  return date.toISOString();
}

function heroImage(value: unknown, file: string): PostImage | undefined {
  if (value == null) return undefined;
  if (typeof value !== "object") throw new Error(`${file}: "heroImage" must be an object.`);
  const image = value as Record<string, unknown>;
  return {
    src: text(image.src, "heroImage.src", file),
    alt: optionalText(image.alt) ?? "",
    width: typeof image.width === "number" ? image.width : undefined,
    height: typeof image.height === "number" ? image.height : undefined,
  };
}

function readPost(fileName: string): Post {
  const raw = fs.readFileSync(path.join(POSTS_DIR, fileName), "utf8");
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error(`${fileName}: missing YAML frontmatter.`);

  const data = (parse(match[1]) ?? {}) as Record<string, unknown>;
  const slug = optionalText(data.slug) ?? fileName.replace(/\.md$/, "");

  return {
    slug,
    title: text(data.title, "title", fileName),
    date: isoDate(data.date, "date", fileName),
    updated: data.updated == null ? undefined : isoDate(data.updated, "updated", fileName),
    excerpt: text(data.excerpt, "excerpt", fileName),
    description: optionalText(data.description),
    seoTitle: optionalText(data.seoTitle),
    readTime: optionalText(data.readTime),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    heroImage: heroImage(data.heroImage, fileName),
    draft: data.draft === true,
    body: match[2].trim(),
  };
}

/** Every published post in content/posts, newest first (same-day posts by slug). */
export const getPosts = cache((): Post[] =>
  fs
    .readdirSync(POSTS_DIR)
    .filter((fileName) => fileName.endsWith(".md"))
    .map(readPost)
    .filter((post) => !post.draft)
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)),
);

export function getPost(slug: string): Post | undefined {
  return getPosts().find((post) => post.slug === slug);
}
