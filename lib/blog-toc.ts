// Table of contents helpers for blog posts: anchor ids for headings and the outline levels they
// render at. Shared by the post page (lib/render-post.ts) and the Contents box.

export interface TocHeading {
  id: string;
  text: string;
  /** Heading level, 2-6 (matches h2..h6). */
  level: number;
}

/** Turn heading text into a URL-safe anchor slug. */
export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "section"
  );
}

/**
 * Give each heading (in document order) a unique anchor id; duplicate slugs get a numeric
 * suffix. Headings without text get no TOC entry, id, or outline level, so callers skip them.
 */
export function tocHeadings(headings: { text: string; level: number }[]): TocHeading[] {
  const seen = new Map<string, number>();
  return headings.map(({ text, level }) => {
    const base = slugify(text);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return { id: count === 0 ? base : `${base}-${count}`, text, level };
  });
}

/**
 * The heading level each heading should render at, so the page outline never skips a level: the
 * post title is the h1, the shallowest heading in the content becomes h2, and each heading goes
 * at most one level deeper than the one before it (an h3 straight after the title renders as h2).
 */
export function outlineLevels(headings: TocHeading[]): number[] {
  const top = Math.min(...headings.map((h) => h.level));
  let previous = 1;
  return headings.map((h) => {
    previous = Math.min(Math.max(h.level - top + 2, 2), previous + 1, 6);
    return previous;
  });
}
