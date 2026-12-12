import type { Metadata } from "next";
import { PostIndex } from "@/components/post-index";
import { RetroPage, RetroTitle } from "@/components/retro-page";
import { FEED_ALTERNATE, SITE_IMAGE, SITE_NAME, TWITTER_HANDLE } from "@/lib/site-content";

const title = `Blog | ${SITE_NAME}`;

export const metadata: Metadata = {
  title: "Blog",
  openGraph: {
    type: "website",
    url: "/blog",
    siteName: SITE_NAME,
    title,
    locale: "en_US",
    images: [SITE_IMAGE],
  },
  twitter: {
    card: "summary",
    site: TWITTER_HANDLE,
    creator: TWITTER_HANDLE,
    title,
    images: [SITE_IMAGE],
  },
  alternates: {
    canonical: "/blog",
    types: {
      "text/markdown": "/blog.md",
      ...FEED_ALTERNATE,
    },
  },
};

export default function BlogPage() {
  return (
    <RetroPage>
      <RetroTitle subtitle="Everything written here, newest first.">All posts</RetroTitle>
      <PostIndex />
    </RetroPage>
  );
}
