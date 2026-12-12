import { getPosts } from "@/lib/posts";
import { SITE_URL } from "@/lib/site-content";
import { renderRss, textResponse } from "@/lib/site-files";

// Prerendered from content/posts at build time.
export const dynamic = "force-static";

export function GET() {
  return textResponse(renderRss(getPosts(), SITE_URL), "application/rss+xml");
}
