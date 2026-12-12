# AGENTS.md - AI Agent Guidelines for celeroncoder.com

> Personal portfolio website built with Next.js 13 (App Router), TypeScript, and Tailwind CSS.

## Build & Development Commands

```bash
pnpm dev          # Start development server
pnpm build        # Build for production
pnpm start        # Start production server
pnpm lint         # Run Next.js ESLint
```

**Note**: No test suite configured.

---

## Project Structure

```
app/                    # Next.js 13 App Router
├── globals.css         # Tailwind CSS + CSS variables
├── layout.tsx          # Root layout with metadata
└── page.tsx            # Main page (client component)

components/
├── ui/                 # Reusable UI primitives (Card, Section, Separator)
├── about.tsx, blogs.tsx, projects.tsx, stack.tsx  # Content sections
├── greeting.tsx, links.tsx, logo.tsx, footer.tsx  # Layout components

lib/
├── hooks.ts            # Custom hooks (useRedirect)
├── posts.ts            # Reads blog posts from content/posts
├── render-post.ts      # Post Markdown -> HTML (heading ids, highlight.js)
└── utils.ts            # Utility functions (cn)

content/posts/          # Blog posts: <slug>.md, YAML frontmatter + Markdown body
public/posts/<slug>/    # Images used by a post, linked as /posts/<slug>/<file>
scripts/                # One-off export-payload-posts.mjs (the old Payload CMS -> Markdown)
```

---

## Code Style Guidelines

### TypeScript

- **Strict mode** enabled
- Use `type` imports: `import type { Metadata } from "next"`
- Inline prop types with `React.FC<>`:
  ```tsx
  export const Card: React.FC<{
    children: React.ReactNode;
    className?: string;
  }> = ({ children, className = "" }) => { ... }
  ```
- Export types alongside components when reusable
- **Never use** `as any`, `@ts-ignore`, or `@ts-expect-error`

### Imports (Order)

1. React/Next.js imports
2. External libraries (lucide-react, motion, radix-ui)
3. Internal components (`@/components/...`)
4. Internal utilities (`@/lib/...`)

**Path alias**: Always use `@/` for internal imports.

### Component Patterns

- **Named exports**: `export function Component()` or `export const Component`
- **"use client"** at file top for components using motion, hooks, or event handlers
- **Functional components only**
- **File naming**: kebab-case (`project-card.tsx`)

### Styling (Tailwind CSS)

- Use `cn()` from `@/lib/utils` for conditional classes:
  ```tsx
  className={cn("base-classes", conditional && "extra-classes", className)}
  ```
- **Responsive**: Mobile-first with `sm:`, `md:`, `lg:` prefixes
- **Early-web theme**: white page, Times New Roman (`font-serif`), classic blue/purple underlined links (set
  globally in `globals.css`), thin `#a2a9b1` rules and boxes. Every page renders inside `<RetroPage>`
  (`components/retro-page.tsx`), which adds the link bar, footer, and the animated ASCII background
  (`components/ascii-background.tsx`). Use `<RetroTitle>` for page titles.

### Animation Patterns

Uses `motion/react` with consistent fade-in:

```tsx
// Standard animation
<motion.div
  initial={{ opacity: 0, y: 20 }}
  whileInView={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.8 }}
/>

// Staggered list (use idx * 0.4 for delay)
{items.map((item, idx) => (
  <motion.div transition={{ duration: 0.8, delay: idx * 0.4 }}>
    <ItemComponent {...item} />
  </motion.div>
))}
```

### Data Patterns

Static data as typed arrays above components:

```tsx
const projects: Project[] = [{ title: "...", description: "..." }];

export function Projects() {
  return <Section title="projects">{projects.map(...)}</Section>;
}
```

---

## Key Dependencies

| Package | Purpose |
|---------|---------|
| `next` (13.4.3) | React framework (App Router) |
| `motion` | Animation library |
| `tailwindcss` + `tailwind-merge` + `clsx` | Styling |
| `@radix-ui/react-separator` | Accessible separator |
| `lucide-react` | Icon library |

---

## Common Gotchas

1. **Client components**: Components using `motion`, hooks, or event handlers need `"use client"`
2. **Fonts**: none are loaded; the site uses system Times New Roman / Courier New on purpose.
3. **Anchor navigation**: Section IDs use lowercase (`id={title.toLowerCase()}`)
4. **Home page**: name, then the full post list (`components/post-index.tsx`). The Markdown mirror
   (`lib/markdown-pages.ts`) matches it: name, all posts, contact links.
5. **SEO**: site-wide name, OG/Twitter image (the GitHub avatar URL) and handle live in
   `lib/site-content.ts`. There is deliberately no site-wide description. Child `openGraph`/`twitter`
   objects replace the layout's wholesale, so pages that set them must pass every field (including `images`).
6. **No API routes**: Static portfolio site
7. **Blog posts** are plain Markdown (CommonMark + GFM, no MDX) in `content/posts/<slug>.md`, kept
   framework-agnostic. Frontmatter: `title`, `slug`, `date`, `updated`, `excerpt` (post list and
   Markdown mirror), optional `description` (meta description, falls back to `excerpt`), `seoTitle`,
   `readTime`, `tags`, `heroImage` (`src`, `alt`, `width`, `height`), and `draft: true` to hide a post.
   Adding or editing a post means a new build; there is no CMS or database.
8. **Site files**: `robots.txt`, `favicon.ico` and `apple-touch-icon.png` are static in `public/`.
   `/sitemap.xml`, `/rss.xml` and `/llms.txt` are force-static route handlers rendered by
   `lib/site-files.ts` and `lib/markdown-pages.ts`. Redirects live in `vercel.json`, not
   `next.config.ts`, so they outlive the framework. Pages that set `alternates` spread in
   `FEED_ALTERNATE` to keep the RSS link.

---

## Adding New Features

### New Section
1. Create component in `components/`
2. Wrap content in `<Section title="name">`
3. Add `"use client"` if using motion
4. Import in `app/page.tsx`
5. Update `links` array in `page.tsx` and `footer.tsx`

### New Card Type
1. Create in `components/ui/`
2. Export type + component
3. Extend base `<Card>` component
