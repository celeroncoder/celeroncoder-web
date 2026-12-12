import type { Post } from "@/lib/posts";
import { profile } from "@/lib/site-content";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function postUrl(origin: string, slug: string): string {
  return new URL(`/blog/${encodeURIComponent(slug)}`, origin).toString();
}

function lastModified(post: Post): string {
  return post.updated ?? post.date;
}

/** sitemaps.org XML: home, the post list, and every published post. */
export function renderSitemap(posts: Post[], origin: string): string {
  const newest = posts.map(lastModified).sort().at(-1);
  const pages = [
    { url: new URL("/", origin).toString(), lastmod: newest },
    { url: new URL("/blog", origin).toString(), lastmod: newest },
    ...posts.map((post) => ({ url: postUrl(origin, post.slug), lastmod: lastModified(post) })),
  ];

  const entries = pages.map((page) =>
    [
      "  <url>",
      `    <loc>${escapeXml(page.url)}</loc>`,
      ...(page.lastmod ? [`    <lastmod>${page.lastmod}</lastmod>`] : []),
      "  </url>",
    ].join("\n"),
  );

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
  ].join("\n");
}

/** RSS 2.0 feed of every published post, newest first. */
export function renderRss(posts: Post[], origin: string): string {
  const items = posts.map((post) => {
    const link = postUrl(origin, post.slug);
    return [
      "    <item>",
      `      <title>${escapeXml(post.title)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      `      <pubDate>${new Date(post.date).toUTCString()}</pubDate>`,
      `      <description>${escapeXml((post.description || post.excerpt).trim())}</description>`,
      "    </item>",
    ].join("\n");
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(profile.name)}</title>`,
    `    <link>${escapeXml(new URL("/", origin).toString())}</link>`,
    `    <description>${escapeXml(`Blog posts by ${profile.name}.`)}</description>`,
    "    <language>en</language>",
    `    <atom:link href="${escapeXml(new URL("/rss.xml", origin).toString())}" rel="self" type="application/rss+xml" />`,
    ...items,
    "  </channel>",
    "</rss>",
  ].join("\n");
}

/** A static site file. vercel.json sets the Content-Type headers that differ from Vercel's defaults. */
export function textFile(body: string, contentType: string): Response {
  return new Response(`${body.trim()}\n`, {
    headers: { "Content-Type": `${contentType}; charset=utf-8` },
  });
}
