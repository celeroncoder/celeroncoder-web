import type { APIRoute } from "astro";
import { markdownFile, renderHomeMarkdown } from "@/lib/markdown-pages";
import { getPosts } from "@/lib/posts";
import { SITE_URL } from "@/lib/site-content";

// Also served at /.md (a vercel.json rewrite).
export const GET: APIRoute = async () => markdownFile(renderHomeMarkdown(await getPosts(), SITE_URL));
