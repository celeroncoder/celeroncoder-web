import fs from "node:fs";
import path from "node:path";
import hljs from "highlight.js";
import { imageSize } from "image-size";
import { Marked, type Token } from "marked";
import { outlineLevels, tocHeadings, type TocHeading } from "@/lib/blog-toc";

const CODE_BLOCK_CLASS =
  "hljs overflow-x-auto border border-[#eaecf0] !bg-[#f8f9fa] p-3 text-[13px] leading-relaxed";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** The plain text of inline tokens, as a reader sees it (no Markdown syntax). */
function plainText(tokens: Token[] = []): string {
  return tokens
    .map((token) => {
      if ("tokens" in token && token.tokens) return plainText(token.tokens);
      if (token.type === "br") return " ";
      return "text" in token ? token.text : "";
    })
    .join("");
}

/** Width and height of an image in public/, so it reserves its space before it loads. */
function localImageSize(src: string): { width?: number; height?: number } {
  if (!src.startsWith("/") || src.startsWith("//")) return {};
  const file = path.join(process.cwd(), "public", decodeURIComponent(src.split(/[?#]/)[0]));
  const { width, height } = imageSize(fs.readFileSync(file));
  return { width, height };
}

export type RenderedPost = {
  html: string;
  headings: TocHeading[];
  /** The level each heading in `headings` renders at (see outlineLevels). */
  levels: number[];
};

/**
 * Render a post's Markdown body to HTML. Headings get anchor ids and outline levels for the
 * Contents box, and fenced code is highlighted with highlight.js on the server.
 */
export function renderPost(markdown: string): RenderedPost {
  const marked = new Marked({ gfm: true });
  const tokens = marked.lexer(markdown);

  const found: { text: string; level: number }[] = [];
  marked.walkTokens(tokens, (token) => {
    if (token.type !== "heading") return;
    const text = plainText(token.tokens).trim();
    if (text) found.push({ text, level: token.depth });
  });
  const headings = tocHeadings(found);
  const levels = outlineLevels(headings);

  let headingIndex = 0;
  marked.use({
    renderer: {
      heading({ tokens: inline, depth }) {
        const content = this.parser.parseInline(inline);
        if (!plainText(inline).trim()) return `<h${depth}>${content}</h${depth}>\n`;
        const index = headingIndex++;
        const level = levels[index] ?? depth;
        // scroll-mt offsets the sticky-header gap when jumping to an anchor.
        return `<h${level} id="${headings[index].id}" class="scroll-mt-24">${content}</h${level}>\n`;
      },
      code({ text, lang }) {
        // Falls back to auto-detection when the fence language isn't a highlight.js grammar.
        const language = lang?.trim().split(/\s+/)[0];
        const highlighted =
          language && hljs.getLanguage(language)
            ? hljs.highlight(text, { language, ignoreIllegals: true }).value
            : hljs.highlightAuto(text).value;
        return `<pre class="${CODE_BLOCK_CLASS}"><code>${highlighted}</code></pre>\n`;
      },
      image({ href, text, title, tokens: altTokens }) {
        const { width, height } = localImageSize(href);
        const attributes = [
          `src="${escapeHtml(href)}"`,
          `alt="${escapeHtml(altTokens ? plainText(altTokens) : text)}"`,
          title ? `title="${escapeHtml(title)}"` : "",
          width && height ? `width="${width}" height="${height}"` : "",
        ].filter(Boolean);
        return `<img ${attributes.join(" ")}>`;
      },
    },
  });

  return { html: marked.parser(tokens), headings, levels };
}
