import type { Post } from "@/lib/posts";
import {
  profile,
  socialLinks,
  writingLinks,
} from "@/lib/site-content";

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return DATE_FORMATTER.format(date);
}

function singleLine(value: string): string {
  return value.replace(/\s*\n\s*/g, " ");
}

function escapeLinkLabel(value: string): string {
  return singleLine(value).replace(/([\\[\]])/g, "\\$1");
}

function absoluteUrl(origin: string, pathname: string): string {
  return new URL(pathname, origin).toString();
}

function markdownLink(label: string, url: string): string {
  return `[${escapeLinkLabel(label)}](${url.replace(/\)/g, "%29")})`;
}

function postMarkdownUrl(origin: string, slug: string): string {
  return absoluteUrl(origin, `/blog/${encodeURIComponent(slug)}.md`);
}

function postHtmlUrl(origin: string, slug: string): string {
  return absoluteUrl(origin, `/blog/${encodeURIComponent(slug)}`);
}

export function renderHomeMarkdown(posts: Post[], origin: string): string {
  const postItems = posts.map(
    (post) =>
      `- ${markdownLink(post.title, postMarkdownUrl(origin, post.slug))} (${formatDate(post.date)})`,
  );

  const contactLinks = [
    markdownLink("Email", `mailto:${profile.email}`),
    ...socialLinks.map((link) => markdownLink(link.name, link.url)),
    ...writingLinks.map((link) => markdownLink(link.name, link.url)),
  ];

  return [
    `# ${profile.name}`,
    "## Posts",
    postItems.length > 0 ? postItems.join("\n") : "No posts yet.",
    "## Contact",
    contactLinks.map((link) => `- ${link}`).join("\n"),
  ].join("\n\n");
}

export function renderBlogIndexMarkdown(posts: Post[], origin: string): string {
  const entries = posts.map((post) => {
    const details = [`Published: ${formatDate(post.date)}`];
    if (post.readTime) details.push(`Read time: ${post.readTime}`);

    return [
      `## ${markdownLink(post.title, postMarkdownUrl(origin, post.slug))}`,
      details.join(" | "),
      post.excerpt,
      markdownLink("HTML page", postHtmlUrl(origin, post.slug)),
    ].join("\n\n");
  });

  return [
    "# Blog",
    `Blog posts by ${profile.name}.`,
    entries.length > 0 ? entries.join("\n\n") : "No posts yet.",
    markdownLink("Home", absoluteUrl(origin, "/.md")),
  ].join("\n\n");
}

/** llms.txt (llmstxt.org): a short summary and every post, linked to its Markdown mirror. */
export function renderLlmsTxt(posts: Post[], origin: string): string {
  const postItems = posts.map(
    (post) =>
      `- ${markdownLink(post.title, postMarkdownUrl(origin, post.slug))}: ${singleLine(post.excerpt)}`,
  );

  return [
    `# ${profile.name}`,
    `> Personal website and blog of ${profile.name}. Every page is also served as Markdown: add \`.md\` to its URL.`,
    "## Posts",
    postItems.length > 0 ? postItems.join("\n") : "No posts yet.",
    "## Pages",
    [
      `- ${markdownLink("Home", absoluteUrl(origin, "/.md"))}: name, every post, and contact links`,
      `- ${markdownLink("All posts", absoluteUrl(origin, "/blog.md"))}: every post with its date and summary`,
    ].join("\n"),
  ].join("\n\n");
}

/** Point root-relative link and image targets (e.g. /posts/<slug>/x.png) at the site. */
function absolutizeTargets(markdown: string, origin: string): string {
  return markdown.replace(/\]\(\/(?!\/)/g, `](${origin}/`);
}

export function renderBlogPostMarkdown(post: Post, origin: string): string {
  const details = [`Published: ${formatDate(post.date)}`];

  if (post.readTime) details.push(`Read time: ${post.readTime}`);
  if (post.tags.length > 0) {
    details.push(`Tags: ${post.tags.join(", ")}`);
  }

  const sections = [
    `# ${singleLine(post.title)}`,
    `> ${singleLine(post.excerpt)}`,
    details.join(" | "),
    `Canonical HTML: ${postHtmlUrl(origin, post.slug)}`,
  ];

  if (post.heroImage) {
    sections.push(
      `![${escapeLinkLabel(post.heroImage.alt || post.title)}](${absoluteUrl(origin, post.heroImage.src).replace(/\)/g, "%29")})`,
    );
  }

  if (post.body) sections.push(absolutizeTargets(post.body, origin));

  sections.push(
    markdownLink("All posts", absoluteUrl(origin, "/blog.md")),
  );

  return sections.join("\n\n");
}

export function markdownResponse(
  markdown: string,
  filename: string,
  status = 200,
): Response {
  const headers = new Headers({
    "Cache-Control":
      status === 200
        ? "public, s-maxage=60, stale-while-revalidate=300"
        : "no-store",
    "Content-Disposition": `inline; filename="${filename.replace(/[^a-zA-Z0-9._-]/g, "-")}"`,
    "Content-Type": "text/markdown; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  });

  if (status >= 400) headers.set("X-Robots-Tag", "noindex");

  return new Response(`${markdown.trim()}\n`, { headers, status });
}
