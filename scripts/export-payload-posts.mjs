#!/usr/bin/env node
/**
 * One-off export of the Payload CMS content to Markdown files in the repo.
 *
 *   DATABASE_URI=postgres://... BLOB_READ_WRITE_TOKEN=vercel_blob_rw_... node scripts/export-payload-posts.mjs
 *
 * Reads the Payload Postgres database and nothing else: the session is read-only
 * (default_transaction_read_only plus a READ ONLY transaction) and it only runs SELECTs.
 * Media referenced by posts is downloaded from the Blob store's public CDN (plain GETs;
 * BLOB_STORE_ID works instead of the token, which is only parsed for the store id).
 *
 * Writes content/posts/<slug>.md (YAML frontmatter + CommonMark/GFM body) and
 * public/posts/<slug>/<file> for images, overwriting earlier exports of the same posts.
 * Posts that are not published (Payload drafts) get "draft: true". Unknown rich text node
 * types fail the export instead of being dropped.
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { stringify } from "yaml";

const ROOT = path.resolve(import.meta.dirname, "..");
const POSTS_DIR = path.join(ROOT, "content/posts");
const MEDIA_DIR = path.join(ROOT, "public/posts");

const IS_BOLD = 1;
const IS_ITALIC = 2;
const IS_STRIKETHROUGH = 4;
const IS_UNDERLINE = 8;
const IS_CODE = 16;
const IS_SUBSCRIPT = 32;
const IS_SUPERSCRIPT = 64;
const IS_HIGHLIGHT = 128;

function blobBaseUrl() {
  const fromToken = process.env.BLOB_READ_WRITE_TOKEN?.match(/^vercel_blob_rw_([a-z\d]+)_[a-z\d]+$/i)?.[1];
  const storeId = (fromToken ?? process.env.BLOB_STORE_ID?.replace(/^store_/, ""))?.toLowerCase();
  if (!storeId) throw new Error("Set BLOB_READ_WRITE_TOKEN or BLOB_STORE_ID to download media.");
  return "https://" + storeId + ".public.blob.vercel-storage.com";
}

async function readDatabase() {
  if (!process.env.DATABASE_URI) throw new Error("Set DATABASE_URI.");
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URI,
    options: "-c default_transaction_read_only=on",
  });
  await client.connect();
  try {
    await client.query("BEGIN READ ONLY");
    const columns = new Set(
      (
        await client.query(
          "select column_name from information_schema.columns where table_schema = current_schema() and table_name = 'posts'",
        )
      ).rows.map((row) => row.column_name),
    );
    const posts = (await client.query('select * from posts order by published_at desc, id')).rows;
    const media = (await client.query("select * from media")).rows;
    const tags = (
      await client.query(
        'select r.parent_id, t.name from posts_rels r join tags t on t.id = r.tags_id where r.path = $1 order by r.parent_id, r."order"',
        ["tags"],
      )
    ).rows;
    await client.query("COMMIT");
    return { posts, media, tags, hasStatus: columns.has("_status") };
  } finally {
    await client.end();
  }
}

/** A code span that survives backticks inside the code. */
function codeSpan(text) {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longest + 1);
  const pad = text.startsWith("`") || text.endsWith("`") ? " " : "";
  return fence + pad + text + pad + fence;
}

/** Escape what Markdown would read as syntax; underscores inside words are left alone. */
function escapeText(text) {
  return text
    .replace(/[\\`*~[\]]/g, "\\$&")
    .replace(/(^|[^\p{L}\p{N}])_|_(?=$|[^\p{L}\p{N}])/gu, (match) => match.replace("_", "\\_"))
    .replace(/<(?=[A-Za-z/!?])/g, "\\<")
    .replace(/&(?=#?\w+;)/g, "&amp;");
}

/** Escape a line start that Markdown would read as a heading, quote, list item, or rule. */
function escapeLineStart(line) {
  if (/^(#{1,6}(\s|$)|>|[-+](\s|$)|=+\s*$)/.test(line)) return "\\" + line;
  return line.replace(/^(\d+)([.)])(?=\s|$)/, "$1\\$2");
}

function formatText(text, format) {
  if (format & IS_CODE) return codeSpan(text);
  text = escapeText(text);
  const [, lead, core, trail] = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!core) return text;
  let out = core;
  if (format & IS_STRIKETHROUGH) out = "~~" + out + "~~";
  if (format & IS_ITALIC) out = "*" + out + "*";
  if (format & IS_BOLD) out = "**" + out + "**";
  if (format & IS_UNDERLINE) out = "<u>" + out + "</u>";
  if (format & IS_SUBSCRIPT) out = "<sub>" + out + "</sub>";
  if (format & IS_SUPERSCRIPT) out = "<sup>" + out + "</sup>";
  if (format & IS_HIGHLIGHT) out = "<mark>" + out + "</mark>";
  return lead + out + trail;
}

function linkDestination(url) {
  return /[\s()<>]/.test(url) ? "<" + url.replace(/[<>]/g, encodeURIComponent) + ">" : url;
}

class Converter {
  constructor({ slug, postsById, mediaById, assets }) {
    this.slug = slug;
    this.postsById = postsById;
    this.mediaById = mediaById;
    this.assets = assets;
  }

  /** Inline children as Markdown lines; each linebreak node starts a new line. */
  inlineLines(nodes) {
    const lines = [""];
    let pendingText = null;
    const flush = () => {
      if (pendingText) lines[lines.length - 1] += formatText(pendingText.text, pendingText.format);
      pendingText = null;
    };
    for (const node of nodes) {
      if (node.type === "text") {
        // Merge neighbours with the same format so "**a****b**" never happens.
        if (pendingText && pendingText.format === node.format) pendingText.text += node.text;
        else {
          flush();
          pendingText = { text: node.text, format: node.format ?? 0 };
        }
        continue;
      }
      flush();
      if (node.type === "linebreak") lines.push("");
      else if (node.type === "tab") lines[lines.length - 1] += "\t";
      else if (node.type === "link" || node.type === "autolink") {
        const label = this.inlineLines(node.children ?? []).join(" ");
        // A "!" typed right before a link is text, not image syntax.
        lines[lines.length - 1] = lines[lines.length - 1].replace(/!$/, "\\!");
        lines[lines.length - 1] += "[" + label + "](" + linkDestination(this.linkUrl(node)) + ")";
      } else throw new Error(this.slug + ": unsupported inline node " + JSON.stringify(node.type));
    }
    flush();
    return lines;
  }

  linkUrl(node) {
    const fields = node.fields ?? {};
    if (fields.linkType === "internal") {
      const doc = fields.doc;
      const id = typeof doc?.value === "object" ? doc.value.id : doc?.value;
      const target = doc?.relationTo === "posts" ? this.postsById.get(id) : null;
      if (!target) throw new Error(this.slug + ": internal link to unknown " + JSON.stringify(doc));
      return "/blog/" + target.slug;
    }
    return fields.url ?? node.url ?? "";
  }

  /**
   * A paragraph-like block. A run of lines that are all pipe rows is a table the author typed
   * with Shift+Enter, so it stays as plain lines (a GFM table). Otherwise one linebreak is a hard
   * break ("\" at line end) and two or more in a row split the text into paragraphs.
   */
  inline(nodes) {
    const lines = this.inlineLines(nodes).map((line) => escapeLineStart(line.trim()));
    const filled = lines.filter(Boolean);
    if (filled.length > 1 && filled.every((line) => /^\|.*\|$/.test(line))) return filled.join("\n");

    const paragraphs = [];
    let current = [];
    for (const line of lines) {
      if (line) current.push(line);
      else if (current.length) {
        paragraphs.push(current);
        current = [];
      }
    }
    if (current.length) paragraphs.push(current);
    return paragraphs.map((paragraph) => paragraph.join("\\\n")).join("\n\n");
  }

  blocks(nodes) {
    return nodes.map((node) => this.block(node)).filter((block) => block !== "");
  }

  block(node) {
    switch (node.type) {
      case "paragraph":
        return this.inline(node.children ?? []);
      case "heading": {
        const level = Number(String(node.tag).replace("h", "")) || 2;
        const text = this.inlineLines(node.children ?? []).map((line) => line.trim()).filter(Boolean).join(" ");
        return text ? "#".repeat(level) + " " + text : "";
      }
      case "quote": {
        const text = this.inline(node.children ?? []);
        return text ? text.split("\n").map((line) => (line ? "> " + line : ">")).join("\n") : "";
      }
      case "list":
        return this.list(node);
      case "horizontalrule":
        return "---";
      case "upload":
        return this.upload(node);
      case "block":
        if (node.fields?.blockType === "Code") return this.code(node.fields);
        throw new Error(this.slug + ": unsupported block " + JSON.stringify(node.fields?.blockType));
      default:
        throw new Error(this.slug + ": unsupported block node " + JSON.stringify(node.type));
    }
  }

  list(node) {
    const items = [];
    let number = node.start ?? 1;
    for (const item of node.children ?? []) {
      const inlineChildren = (item.children ?? []).filter((child) => child.type !== "list");
      const nested = (item.children ?? []).filter((child) => child.type === "list").map((list) => this.list(list));
      // Lexical nests a list in its own list item; it belongs to the item before it.
      if (inlineChildren.length === 0 && nested.length > 0 && items.length > 0) {
        items[items.length - 1] += "\n" + indent(nested.join("\n"));
        continue;
      }
      const marker =
        node.listType === "number" ? number++ + "." : node.listType === "check" ? "- [" + (item.checked ? "x" : " ") + "]" : "-";
      const text = this.inline(inlineChildren);
      let entry = marker + " " + indent(text).trimStart();
      if (nested.length) entry += "\n" + indent(nested.join("\n"));
      items.push(entry.trimEnd());
    }
    return items.join("\n");
  }

  code({ code = "", language }) {
    const body = code.replace(/\n$/, "");
    const longest = Math.max(0, ...(body.match(/^`{3,}/gm) ?? []).map((run) => run.length));
    const fence = "`".repeat(Math.max(3, longest + 1));
    return fence + (language ?? "") + "\n" + body + "\n" + fence;
  }

  upload(node) {
    const id = typeof node.value === "object" ? node.value?.id : node.value;
    const media = this.mediaById.get(id);
    if (!media) throw new Error(this.slug + ": upload of unknown media " + JSON.stringify(id));
    if (!String(media.mime_type ?? "").startsWith("image/")) throw new Error(this.slug + ": non-image upload " + media.filename);
    const src = this.assets.add(media.filename);
    return "![" + (media.alt ?? "").replace(/([\\[\]])/g, "\\$1") + "](" + linkDestination(src) + ")";
  }
}

function indent(text) {
  return text
    .split("\n")
    .map((line) => (line ? "    " + line : line))
    .join("\n");
}

/** Files one post needs from the Blob store, downloaded into public/posts/<slug>/. */
class Assets {
  constructor(slug) {
    this.slug = slug;
    this.files = new Set();
  }

  add(filename) {
    if (!filename || filename.includes("/")) throw new Error(this.slug + ": bad media filename " + JSON.stringify(filename));
    this.files.add(filename);
    return "/posts/" + this.slug + "/" + filename;
  }

  async download(baseUrl) {
    for (const filename of this.files) {
      const response = await fetch(baseUrl + "/" + encodeURIComponent(filename));
      if (!response.ok) throw new Error(this.slug + ": " + filename + " returned HTTP " + response.status);
      const dir = path.join(MEDIA_DIR, this.slug);
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, filename), Buffer.from(await response.arrayBuffer()));
    }
  }
}

function iso(value) {
  return value ? new Date(value).toISOString() : undefined;
}

function heroImage(media, assets) {
  if (!media) return undefined;
  const useHero = Boolean(media.sizes_hero_filename);
  const filename = useHero ? media.sizes_hero_filename : media.filename;
  return {
    src: assets.add(filename),
    alt: media.alt ?? "",
    width: Number(useHero ? media.sizes_hero_width : media.width) || undefined,
    height: Number(useHero ? media.sizes_hero_height : media.height) || undefined,
  };
}

async function main() {
  const { posts, media, tags, hasStatus } = await readDatabase();
  const baseUrl = blobBaseUrl();
  const postsById = new Map(posts.map((post) => [post.id, post]));
  const mediaById = new Map(media.map((item) => [item.id, item]));
  const tagsByPost = new Map();
  for (const tag of tags) tagsByPost.set(tag.parent_id, [...(tagsByPost.get(tag.parent_id) ?? []), tag.name]);

  await mkdir(POSTS_DIR, { recursive: true });
  const summary = [];

  for (const post of posts) {
    if (!post.slug) {
      console.warn("Skipping post " + post.id + " (" + post.title + "): it has no slug and no URL.");
      continue;
    }
    const assets = new Assets(post.slug);
    const converter = new Converter({ slug: post.slug, postsById, mediaById, assets });
    const body = converter.blocks(post.content?.root?.children ?? []).join("\n\n");
    const draft = hasStatus && post._status !== "published";

    const frontmatter = Object.fromEntries(
      Object.entries({
        title: post.title,
        slug: post.slug,
        date: iso(post.published_at),
        updated: iso(post.updated_at),
        excerpt: post.excerpt,
        description: post.meta_description || undefined,
        seoTitle: post.meta_title || undefined,
        readTime: post.read_time || undefined,
        tags: tagsByPost.get(post.id) ?? [],
        heroImage: heroImage(mediaById.get(post.hero_image_id), assets),
        draft: draft || undefined,
      }).filter(([, value]) => value !== undefined),
    );

    await assets.download(baseUrl);
    const file = "---\n" + stringify(frontmatter, { lineWidth: 0 }) + "---\n\n" + body + "\n";
    await writeFile(path.join(POSTS_DIR, post.slug + ".md"), file);
    summary.push(post.slug + (draft ? " (draft)" : "") + (assets.files.size ? ", " + assets.files.size + " image(s)" : ""));
  }

  console.log("Exported " + summary.length + " posts to content/posts:\n- " + summary.join("\n- "));
}

await main();
