# AGENTS.md - AI Agent Guidelines for celeroncoder.com

> Personal website and blog: a static Astro site (TypeScript, Tailwind CSS 3), deployed on Vercel.

## Build & Development Commands

```bash
pnpm dev          # Astro dev server
pnpm build        # Static build into dist/
pnpm preview      # Serve dist/ locally
pnpm check        # astro check (type-checks .astro and .ts files)
```

**Note**: there is no test suite and no linter. Run `pnpm check` and `pnpm build` before shipping.
`pnpm export:payload` is the one-off Payload CMS export that produced `content/posts`; don't rerun it.

---

## Project Structure

```
astro.config.mjs        # site URL, static output, build.format "file", @astrojs/react
vercel.json             # Vercel preset, clean URLs, redirects, rewrites, content-type headers
content/posts/          # Blog posts: <slug>.md, YAML frontmatter + Markdown body
public/                 # Static files (robots.txt, favicon.ico, icons, posts/<slug>/ images)
src/
├── content.config.ts   # "posts" content collection and its frontmatter schema
├── layouts/
│   └── base-layout.astro   # <html>, the whole <head> (title, canonical, OG/Twitter), analytics
├── components/
│   ├── retro-page.astro    # Page shell: ASCII background, link bar, footer (takes head props)
│   ├── retro-title.astro   # Page title with the thin rule; optional "subtitle" slot
│   ├── ascii-background.astro  # Canvas + vanilla script for the animated ASCII noise
│   ├── post-index.astro, contents-box.astro
│   └── vercel-insights.astro   # Vercel Web Analytics + Speed Insights
├── pages/
│   ├── index.astro, blog.astro, blog/[slug].astro, 404.astro
│   ├── index.md.ts, blog.md.ts, blog/[slug].md.ts   # Markdown mirrors
│   └── rss.xml.ts, sitemap.xml.ts, llms.txt.ts
├── lib/
│   ├── posts.ts            # getPosts(): published posts from the collection, newest first
│   ├── render-post.ts      # Post Markdown -> HTML (marked, heading ids, highlight.js)
│   ├── justify-paragraphs.ts   # Client: fast-justify (Knuth-Plass) for post body paragraphs
│   ├── blog-toc.ts         # Heading ids and outline levels for the Contents box
│   ├── markdown-pages.ts   # Markdown mirrors and llms.txt
│   ├── site-files.ts       # sitemap.xml and rss.xml
│   └── site-content.ts     # Site URL, name, OG image, handle, profile and social links
└── styles/globals.css  # Tailwind layers, link colors, highlight.js token colors
scripts/                # One-off export-payload-posts.mjs (the old Payload CMS -> Markdown)
```

---

## Code Style Guidelines

### TypeScript

- **Strict mode** (`astro/tsconfigs/strict`).
- Use `type` imports: `import type { APIRoute } from "astro"`.
- **Never use** `as any`, `@ts-ignore`, or `@ts-expect-error`.
- **Path alias**: `@/` is `src/` (`import { getPosts } from "@/lib/posts"`).

### Imports (Order)

1. Astro and framework imports
2. External libraries
3. Internal components (`@/components/...`, `@/layouts/...`)
4. Internal utilities (`@/lib/...`)

### Components

- `.astro` components render to plain HTML and ship no JavaScript. Keep it that way: pages are
  zero-JS by default.
- File naming: kebab-case (`post-index.astro`).
- Interactivity: prefer a small `<script>` in the component (Astro bundles it, and inlines it when
  small), like `ascii-background.astro`. React is available through `@astrojs/react` for real
  islands (`.tsx` component with a `client:*` directive); use it only when a widget needs it, and
  check the page's JS weight afterwards (the target is under 20 KB gzipped on post pages).
- Watch whitespace in templates: text and an element on separate lines can lose the space between
  them. Keep inline runs on one line.

### Styling (Tailwind CSS 3)

- Plain class strings; `tailwind.config.mjs` scans `src/**/*.{astro,ts,tsx}` (render-post.ts's
  code-block classes included).
- **Responsive**: mobile-first with `sm:`, `md:`, `lg:` prefixes.
- **Early-web theme**: white page, Times New Roman (`font-serif`), classic blue/purple underlined
  links (set globally in `globals.css`), thin `#a2a9b1` rules and boxes. Every page renders inside
  `<RetroPage>`, which adds the link bar, footer, and the ASCII background. Use `<RetroTitle>` for
  page titles.

---

## Key Dependencies

| Package | Purpose |
|---------|---------|
| `astro` (7) | Static site generator, content collections |
| `@astrojs/react` + `react` | Available for React islands; no page uses one yet |
| `tailwindcss` (3) + `@tailwindcss/typography` | Styling (via `postcss.config.mjs`) |
| `marked` + `highlight.js` + `image-size` | Post rendering (`src/lib/render-post.ts`) |
| `fast-justify` (pinned) | Post paragraph justification in the browser (`src/lib/justify-paragraphs.ts`) |
| `@vercel/analytics`, `@vercel/speed-insights` | Vercel Web Analytics and Speed Insights |

---

## Common Gotchas

1. **Fonts**: none are loaded; the site uses system Times New Roman / Courier New on purpose.
2. **Home page**: name, then the full post list. The Markdown mirror (`/.md`, `/index.md`) matches
   it: name, all posts, contact links.
3. **SEO**: `base-layout.astro` writes every head tag from its props; the site-wide name, OG/Twitter
   image (the GitHub avatar URL) and handle live in `src/lib/site-content.ts`. There is
   deliberately no site-wide description. Every page passes its own canonical path and Markdown
   mirror path.
4. **Blog posts** are plain Markdown (CommonMark + GFM, no MDX) in `content/posts/<slug>.md`,
   rendered by `src/lib/render-post.ts`, not Astro's Markdown pipeline, so heading ids and
   highlighting stay stable. Frontmatter (validated in `src/content.config.ts`): `title`, `slug`,
   `date`, `updated`, `excerpt` (post list and Markdown mirror), optional `description` (meta
   description, falls back to `excerpt`), `seoTitle`, `readTime`, `tags`, `heroImage` (`src`,
   `alt`, `width`, `height`), and `draft: true` to hide a post everywhere. Always read posts
   through `getPosts()`, which drops drafts. Adding or editing a post means a new build.
   Body paragraphs (direct `<p>` children of `#post-body`) are served with CSS `text-align: justify`
   and set by `src/lib/justify-paragraphs.ts` in the browser: 11 KB gz on every post page, plus
   16 KB gz of hyphenation patterns on columns under 440px. A paragraph holding anything but
   inline text (an image) keeps the CSS justify.
5. **URLs**: `build.format: "file"` writes `blog/<slug>.html`; Vercel's `cleanUrls` serves it at
   `/blog/<slug>` and `trailingSlash: false` redirects `/blog/` to `/blog`. `/.md` is a
   `vercel.json` rewrite to `/index.md` (Astro can't emit a file named `.md`). Redirects, rewrites
   and content-type headers all live in `vercel.json`.
6. **Static only**: no server routes, no adapter, no env vars at build or run time.
7. **Site files**: `robots.txt`, `favicon.ico`, `icon.svg` and `apple-touch-icon.png` are static in
   `public/`. `/sitemap.xml`, `/rss.xml` and `/llms.txt` are endpoints in `src/pages`.
8. **Analytics**: Vercel Web Analytics and Speed Insights (`vercel-insights.astro`, which reports
   the route, e.g. `/blog/[slug]`). Nothing else: no third-party scripts. Cloudflare
   works at the zone level; nothing in code.
