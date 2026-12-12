import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ContentsBox } from "@/components/contents-box";
import { RetroPage, RetroTitle } from "@/components/retro-page";
import { getPost, getPosts } from "@/lib/posts";
import { renderPost } from "@/lib/render-post";
import {
  FEED_ALTERNATE,
  SITE_IMAGE,
  SITE_NAME,
  SITE_URL,
  TWITTER_HANDLE,
} from "@/lib/site-content";

// Every post is prerendered from content/posts; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map((post) => ({ slug: post.slug }));
}

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);

  if (!post) return { title: "Post not found", robots: { index: false, follow: false } };

  const title = post.seoTitle || post.title;
  const description = post.description || post.excerpt;
  const url = `/blog/${slug}`;
  const hero = post.heroImage;
  const image = hero
    ? {
        url: hero.src,
        alt: hero.alt || title,
        ...(hero.width && hero.height ? { width: hero.width, height: hero.height } : {}),
      }
    : SITE_IMAGE;

  return {
    title,
    description,
    openGraph: {
      type: "article",
      url,
      siteName: SITE_NAME,
      title,
      description,
      locale: "en_US",
      publishedTime: post.date,
      modifiedTime: post.updated,
      authors: [SITE_URL],
      images: [image],
    },
    twitter: {
      card: hero ? "summary_large_image" : "summary",
      site: TWITTER_HANDLE,
      creator: TWITTER_HANDLE,
      title,
      description,
      images: [image],
    },
    alternates: {
      canonical: url,
      types: {
        "text/markdown": `/blog/${slug}.md`,
        ...FEED_ALTERNATE,
      },
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);

  if (!post) notFound();

  const { html, headings, levels } = renderPost(post.body);
  const heroImage = post.heroImage;

  const published = new Date(post.date).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <RetroPage>
      <article>
        <RetroTitle
          subtitle={
            <span suppressHydrationWarning>
              {published}
              {post.readTime && (
                <> &middot; {/^\d+$/.test(post.readTime) ? `${post.readTime} min read` : post.readTime}</>
              )}
            </span>
          }
        >
          {post.title}
        </RetroTitle>

        {heroImage && (
          <figure className="mb-5 border border-[#c8ccd1] bg-[#f8f9fa] p-1">
            <Image
              src={heroImage.src}
              alt={heroImage.alt}
              width={heroImage.width ?? 1200}
              height={heroImage.height ?? 630}
              preload
              sizes="(max-width: 768px) 100vw, 704px"
              className="h-auto w-full border border-[#c8ccd1]"
            />
          </figure>
        )}

        <ContentsBox headings={headings} levels={levels} />

        <div
          className="prose max-w-none font-serif text-[17px] text-black prose-headings:font-serif prose-headings:font-normal prose-headings:text-black prose-h2:border-b prose-h2:border-[#a2a9b1] prose-h2:pb-1 prose-h2:text-[1.6rem] prose-h3:text-[1.25rem] prose-h3:font-bold prose-a:font-normal prose-a:text-[#0000ee] [&_a:visited]:text-[#551a8b] prose-strong:text-black prose-blockquote:border-[#a2a9b1] prose-blockquote:font-normal prose-blockquote:not-italic prose-blockquote:text-[#202122] [&_blockquote_p]:before:content-none [&_blockquote_p]:after:content-none prose-code:font-normal prose-code:before:content-none prose-code:after:content-none [&_:not(pre)>code]:border [&_:not(pre)>code]:border-[#eaecf0] [&_:not(pre)>code]:bg-[#f8f9fa] [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:text-[0.85em]"
          dangerouslySetInnerHTML={{ __html: html }}
        />

        {post.tags.length > 0 && (
          <div className="mt-10 border border-[#a2a9b1] bg-[#f8f9fa] px-3 py-2 text-sm">
            Categories:{" "}
            {post.tags.map((tag, i) => (
              <span key={tag}>
                {i > 0 && " | "}
                {tag}
              </span>
            ))}
          </div>
        )}

        <p className="mt-6 text-sm">
          &larr; <Link href="/blog">Back to all posts</Link>
        </p>
      </article>
    </RetroPage>
  );
}
