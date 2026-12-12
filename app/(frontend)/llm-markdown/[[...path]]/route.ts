import {
  markdownResponse,
  renderBlogIndexMarkdown,
  renderBlogPostMarkdown,
  renderHomeMarkdown,
} from "@/lib/markdown-pages";
import { getPost, getPosts } from "@/lib/posts";
import { SITE_URL } from "@/lib/site-content";

// Prerendered from content/posts at build time, like the HTML pages; any other path is a 404.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [
    { path: [] },
    { path: ["index"] },
    { path: ["blog"] },
    ...getPosts().map((post) => ({ path: ["blog", post.slug] })),
  ];
}

type RouteContext = {
  params: Promise<{ path?: string[] }>;
};

function notFoundResponse() {
  return markdownResponse(
    "# 404\n\nThe requested page does not exist.",
    "404.md",
    404,
  );
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { path = [] } = await params;
  const origin = SITE_URL;
  const isHome = path.length === 0 || (path.length === 1 && path[0] === "index");
  const isBlogIndex = path.length === 1 && path[0] === "blog";
  const isBlogPost = path.length === 2 && path[0] === "blog";

  if (isHome) return markdownResponse(renderHomeMarkdown(getPosts(), origin), "index.md");

  if (isBlogIndex) return markdownResponse(renderBlogIndexMarkdown(getPosts(), origin), "blog.md");

  const post = isBlogPost ? getPost(path[1]) : undefined;
  if (!post) return notFoundResponse();

  return markdownResponse(renderBlogPostMarkdown(post, origin), `${post.slug}.md`);
}
