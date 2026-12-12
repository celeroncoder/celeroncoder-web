import type { APIRoute } from "astro";
import { getPosts } from "@/lib/posts";
import { SITE_URL } from "@/lib/site-content";
import { renderSitemap, textFile } from "@/lib/site-files";

export const GET: APIRoute = async () => textFile(renderSitemap(await getPosts(), SITE_URL), "application/xml");
