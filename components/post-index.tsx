import Link from "next/link";
import { getPosts } from "@/lib/posts";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Every post as a plain bulleted list of links, newest first. */
export function PostIndex() {
  const posts = getPosts();

  if (posts.length === 0) return <p>No posts yet.</p>;

  return (
    <ul className="list-disc space-y-1.5 pl-6">
      {posts.map((post) => (
        <li key={post.slug}>
          <Link href={`/blog/${post.slug}`}>{post.title}</Link>{" "}
          <span suppressHydrationWarning className="whitespace-nowrap text-sm text-[#54595d]">
            ({formatDate(post.date)})
          </span>
        </li>
      ))}
    </ul>
  );
}
