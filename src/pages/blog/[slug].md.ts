import type { APIRoute, GetStaticPaths } from "astro";
import { markdownFile, renderBlogPostMarkdown } from "@/lib/markdown-pages";
import { getPosts, type Post } from "@/lib/posts";
import { SITE_URL } from "@/lib/site-content";

export const getStaticPaths = (async () =>
  (await getPosts()).map((post) => ({ params: { slug: post.slug }, props: { post } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: Post }> = ({ props }) =>
  markdownFile(renderBlogPostMarkdown(props.post, SITE_URL));
