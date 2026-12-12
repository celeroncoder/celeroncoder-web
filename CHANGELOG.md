# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- **Justified post paragraphs**: body paragraphs on blog posts are set with
  [fast-justify](https://github.com/aidenybai/fast-justify) (Knuth-Plass line breaking with TeX's
  US English hyphenation on columns under 440px, whose patterns load only there) by a module
  script on post pages only, and set again when the column width changes. They are served with plain CSS `text-align: justify`, which stays if the script
  doesn't run or fails, or the paragraph holds an image. Links, bold and inline code stay single
  elements, and hyphens are soft hyphens in the text, so screen readers and find-in-page see whole
  words.

### Changed

- **Astro instead of Next.js**: the site is a static Astro 7 build (`dist/`) with the same URLs,
  markup, head tags, Markdown mirrors, and look. Posts are an Astro content collection over
  `content/posts` with typed frontmatter; drafts are left out of every page and file. Pages ship no
  framework JavaScript: the ASCII background is a small inline script, and `@astrojs/react` is
  installed for future islands. The 404 page is now the site's own "Page not found" page instead of
  Next's default. `vercel.json` carries the framework preset, clean URLs, the `/.md` rewrite,
  and the content types of `.md`, `rss.xml` and `llms.txt`.
- **Blog posts are Markdown files in the repo**: Payload CMS is gone. Posts live in
  `content/posts/<slug>.md` (YAML frontmatter + plain Markdown, no MDX) and their images in
  `public/posts/<slug>/`. The home page, `/blog`, posts, and the `.md` mirrors are prerendered
  from these files at build time, with the same URLs, slugs, metadata, heading anchors, and
  highlighted code. Pipe tables typed into the CMS now render as real tables.
  `scripts/export-payload-posts.mjs` (`pnpm export:payload`) is the read-only export that
  produced them.
- **Link previews and SEO**: the site URL is now `https://www.celeroncoder.com`
  (the old `.tech` domain is gone). Every page has Open Graph and Twitter
  cards using the GitHub avatar; posts use their 1200×630 hero crop when they
  have one. The old "Full Stack Web Developer based in Jaipur" title and
  description are removed (pages other than posts have no description), titles use a `%s | Khushal
  Bhardwaj` template, pages set their own canonical URL, and 404s are noindex.
- **Markdown home mirror matches the home page**: `/.md` is now the name,
  every post, and contact links. The old headline,
  skills, about, and projects content is removed from `lib/site-content.ts`.
- **Early-web redesign**: every page is a plain white document in Times New
  Roman with classic blue/purple underlined links, a `[ GitHub | Twitter ]`
  link bar, encyclopedia-style titles, text straight on the page (no card), a
  numbered "Contents" box and a "Categories" box on posts, and light code
  blocks. Behind it runs an animated, dithered ASCII noise background (black on
  white, frozen for reduced motion) that fades almost out behind the text
  column. (`components/retro-page.tsx`, `components/ascii-background.tsx`)
- **Home page goes straight to the posts**: the intro paragraph, skills, about,
  and projects sections are gone; the page is the name and the full post
  list. The link bar only has GitHub and Twitter.

### Removed

- Next.js, Grafana Faro (and its `/o` collector proxy), and the `@vercel/otel` OpenTelemetry
  traces, and the Simple Analytics script. Vercel Web Analytics and Speed Insights stay.
- Payload CMS: the `/admin` panel, the `/api` REST routes, the Postgres adapter, the Vercel Blob
  storage adapter, the Resend email adapter (only used for Payload's admin emails), the Lexical
  editor features, and every `DATABASE_URI`, `PAYLOAD_SECRET`, `BLOB_READ_WRITE_TOKEN`, and
  `RESEND_API_KEY` read in the code.
- The dithering shader backgrounds, the green hover-band blog lists, and the
  scroll-spy table-of-contents sidebar.
- Geist fonts and `scripts/subset-fonts.py` (no web fonts are loaded now), and
  the unused dark card components.

### Added

- **Site files**: `/robots.txt` (allow all, points to the sitemap), `/favicon.ico` and
  `/apple-touch-icon.png` (rasterized from `public/icon.svg`) are static files in `public/`.
  `/sitemap.xml`, `/rss.xml` (with a `<link rel="alternate">` on every page) and `/llms.txt`
  (linking each post's `.md` mirror) are prerendered from `content/posts` at build time; drafts
  are left out. `vercel.json` permanently redirects the old `/blog/winston-transports` URL to
  `/blog/winston-logger-custom-transports`.
- **Markdown page mirrors**: public pages now expose `text/markdown` versions
  at `/.md`, `/index.md`, `/blog.md`, and `/blog/<slug>.md`. Blog posts are
  converted directly from Payload Lexical content, and HTML pages advertise
  their Markdown alternate for discovery.
- **Blog reading sidebar** — a sticky table of contents that scroll-spies the
  current section as you read, with smooth-scroll anchor links to every heading.
  Hierarchy is conveyed through indentation and dimming: `h2` headings are
  prominent, `h3`+ are smaller and muted. A minimal "see all" back link sits at
  the top. The sidebar is shown on `xl`+ screens; below that the back link falls
  back to the top of the article.
  (`components/blog/toc-sidebar.tsx`, `lib/blog-toc.ts`)
- **Heading anchors** — post headings render stable, de-duplicated `id`s, so the
  table of contents and `#fragment` deep links resolve to the correct section.
- **Markdown paste in the post editor** — pasting raw Markdown into the Lexical
  editor now converts to rich text (headings, lists, bold, links, code, …)
  instead of being dropped to plain text. Conversion runs through the editor's
  own Markdown transformers in a detached editor, then inserts the result at the
  cursor as serialized nodes — preserving existing content and custom nodes such
  as code blocks. (`features/markdown-paste/`)
- **Fenced code blocks** — enabled Payload's `CodeBlock`, so ` ``` ` fences work
  via the toolbar, Markdown typing, and Markdown paste. The language field
  accepts any token (e.g. ` ```tree `), not just the preset list.
  (`features/code-block.ts`)
- **Code syntax highlighting** — code blocks render on the public blog with
  highlight.js (github-dark theme), falling back to language auto-detection when
  a fence has no language tag.

### Changed

- **Faster web fonts**: font bytes per page drop from 201,800 to 26,308. Geist Sans
  and Geist Pixel Square are subset into a preloaded core file and a lazy extended
  file (behind `unicode-range`), and Pixel's hinting is dropped; the four unused
  Pixel variants are no longer preloaded. Rendering is unchanged. Regenerate with `uv run scripts/subset-fonts.py`.
  (`lib/fonts/`, `scripts/subset-fonts.py`)
- Typography is now lowercase site-wide (`text-transform: lowercase`).

### Dependencies

- Added `lexical`, `@lexical/markdown`, `@lexical/react`, `@lexical/clipboard`,
  and `@lexical/html` (all `0.35.0`, matching the Payload-bundled version), plus
  `highlight.js`.
