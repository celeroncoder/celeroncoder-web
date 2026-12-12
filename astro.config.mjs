import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import { SITE_URL } from "./src/lib/site-content.ts";

export default defineConfig({
  site: SITE_URL,
  output: "static",
  trailingSlash: "never",
  build: {
    // blog/trpc.html, served at /blog/trpc by vercel.json's cleanUrls.
    format: "file",
  },
  // Posts are rendered by src/lib/render-post.ts (marked + highlight.js), not Astro's Markdown pipeline.
  markdown: { syntaxHighlight: false },
  integrations: [react()],
});
