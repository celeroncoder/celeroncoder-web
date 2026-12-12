import type { APIRoute } from "astro";
import { markdownFile, renderBlogIndexMarkdown } from "@/lib/markdown-pages";
import { getPosts } from "@/lib/posts";
import { SITE_URL } from "@/lib/site-content";

export const GET: APIRoute = async () => markdownFile(renderBlogIndexMarkdown(await getPosts(), SITE_URL));
