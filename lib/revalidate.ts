import { revalidatePath } from "next/cache";

// Payload hooks also run outside a Next.js request (e.g. Payload CLI scripts),
// where revalidatePath throws; there's nothing cached to purge there.
function safeRevalidate(revalidate: () => void) {
  try {
    revalidate();
  } catch (error) {
    console.warn("Skipped page revalidation:", error);
  }
}

/** Rebuild the static pages (HTML and Markdown) that list or show these posts. */
export function revalidatePosts(...posts: ({ slug?: string | null } | null | undefined)[]) {
  safeRevalidate(() => {
    for (const path of ["/", "/blog", "/llm-markdown", "/llm-markdown/blog"]) {
      revalidatePath(path);
    }
    for (const post of posts) {
      if (!post?.slug) continue;
      revalidatePath(`/blog/${post.slug}`);
      revalidatePath(`/llm-markdown/blog/${post.slug}`);
    }
  });
}

/** Rebuild every static page, for rare edits (tags, media) that many posts share. */
export function revalidateAllPages() {
  safeRevalidate(() => revalidatePath("/", "layout"));
}
