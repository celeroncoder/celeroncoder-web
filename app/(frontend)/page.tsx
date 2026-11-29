export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { PostIndex } from "@/components/post-index";
import { RetroPage, RetroTitle } from "@/components/retro-page";
import {
  profile,
  SITE_DESCRIPTION,
  SITE_IMAGE,
  SITE_NAME,
  TWITTER_HANDLE,
} from "@/lib/site-content";

export const metadata: Metadata = {
  title: { absolute: SITE_NAME },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    locale: "en_US",
    images: [SITE_IMAGE],
  },
  twitter: {
    card: "summary",
    site: TWITTER_HANDLE,
    creator: TWITTER_HANDLE,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [SITE_IMAGE],
  },
  alternates: {
    canonical: "/",
    types: {
      "text/markdown": "/.md",
    },
  },
};

export default function Home() {
  return (
    <RetroPage>
      <RetroTitle>{profile.name}</RetroTitle>

      <PostIndex />
    </RetroPage>
  );
}
