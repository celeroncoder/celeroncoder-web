import type { APIRoute } from "astro";
import { getPosts } from "@/lib/posts";
import { SITE_URL } from "@/lib/site-content";
import { renderRss, textFile } from "@/lib/site-files";

export const GET: APIRoute = async () => textFile(renderRss(await getPosts(), SITE_URL), "application/rss+xml");
