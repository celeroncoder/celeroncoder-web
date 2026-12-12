import type { APIRoute } from "astro";
import { renderLlmsTxt } from "@/lib/markdown-pages";
import { getPosts } from "@/lib/posts";
import { SITE_URL } from "@/lib/site-content";
import { textFile } from "@/lib/site-files";

export const GET: APIRoute = async () => textFile(renderLlmsTxt(await getPosts(), SITE_URL), "text/plain");
