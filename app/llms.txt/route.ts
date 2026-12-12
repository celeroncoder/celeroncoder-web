import { renderLlmsTxt } from "@/lib/markdown-pages";
import { getPosts } from "@/lib/posts";
import { SITE_URL } from "@/lib/site-content";
import { textResponse } from "@/lib/site-files";

// Prerendered from content/posts at build time.
export const dynamic = "force-static";

export function GET() {
  return textResponse(renderLlmsTxt(getPosts(), SITE_URL), "text/plain");
}
