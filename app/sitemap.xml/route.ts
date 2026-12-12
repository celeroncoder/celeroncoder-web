import { getPosts } from "@/lib/posts";
import { SITE_URL } from "@/lib/site-content";
import { renderSitemap, textResponse } from "@/lib/site-files";

// Prerendered from content/posts at build time.
export const dynamic = "force-static";

export function GET() {
  return textResponse(renderSitemap(getPosts(), SITE_URL), "application/xml");
}
