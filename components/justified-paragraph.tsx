"use client";

import { useEffect, useRef } from "react";
import type { Prepared, Run } from "fast-justify";

type FastJustify = typeof import("fast-justify");

type Segment = {
  prepared: Prepared<string>;
  nodes: { node: Text; start: number }[];
};

const INLINE_TAGS = new Set(["A", "B", "CODE", "EM", "I", "S", "SPAN", "STRONG", "SUB", "SUP", "U"]);
const ONE_LINE = /^\S+(?: \S+)*$/;

let context: CanvasRenderingContext2D | null = null;

const fontOf = (element: Element) => {
  const style = getComputedStyle(element);
  return `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
};

const measure = (text: string, font: string | undefined) => {
  context ??= document.createElement("canvas").getContext("2d");
  if (!context) return 0;
  context.font = font ?? "";
  return context.measureText(text).width;
};

const edgesOf = (element: Element) => {
  const style = getComputedStyle(element);
  return {
    startEdge: parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth),
    endEdge: parseFloat(style.paddingRight) + parseFloat(style.borderRightWidth),
  };
};

/**
 * Splits the paragraph at <br> into runs fast-justify can measure, one per text node, or returns
 * null when it holds anything other than text and inline formatting (images, embeds).
 */
function readSegments(source: HTMLElement, fj: FastJustify, hyphenate: (word: string) => string[]) {
  const pieces: { runs: Run<string>[]; nodes: Segment["nodes"]; length: number }[] = [
    { runs: [], nodes: [], length: 0 },
  ];

  const walk = (parent: Node): boolean => {
    for (const child of Array.from(parent.childNodes)) {
      if (child instanceof Text) {
        const text = child.data;
        const element = child.parentElement;
        if (!text || !element) continue;
        const piece = pieces[pieces.length - 1];
        const code = element.closest("code");
        const isOneCodeRun = code && code.childNodes.length === 1 && ONE_LINE.test(text);
        piece.runs.push(
          isOneCodeRun
            ? { kind: "unbreakable", text, style: fontOf(element), ...edgesOf(code) }
            : { text, style: fontOf(element) },
        );
        piece.nodes.push({ node: child, start: piece.length });
        piece.length += text.length;
      } else if (child instanceof HTMLBRElement) {
        pieces.push({ runs: [], nodes: [], length: 0 });
      } else if (child instanceof HTMLElement && INLINE_TAGS.has(child.tagName)) {
        if (!walk(child)) return false;
      } else if (!(child instanceof Comment)) {
        return false;
      }
    }
    return true;
  };

  if (!walk(source)) return null;

  return pieces
    .filter((piece) => piece.runs.some((run) => run.text.trim()))
    .map((piece) => ({
      prepared: fj.addHyphenation(fj.prepare(piece.runs, measure), hyphenate, measure),
      nodes: piece.nodes,
    }));
}

/** Copies source text between two offsets, with the inline elements (links, bold, code) around it. */
function cloneBetween(source: HTMLElement, segment: Segment, start: number, end: number) {
  const startNode = segment.nodes.find(({ node, start: at }) => start < at + node.length) ?? segment.nodes[0];
  const endNode = segment.nodes.find(({ node, start: at }) => end <= at + node.length) ?? segment.nodes[segment.nodes.length - 1];
  const range = document.createRange();
  range.setStart(startNode.node, start - startNode.start);
  range.setEnd(endNode.node, end - endNode.start);

  let content: Node = range.cloneContents();
  let ancestor: Node | null = range.commonAncestorContainer;
  if (ancestor instanceof Text) ancestor = ancestor.parentNode;
  while (ancestor && ancestor !== source) {
    const wrapper = ancestor.cloneNode(false);
    wrapper.appendChild(content);
    content = wrapper;
    ancestor = ancestor.parentNode;
  }
  return content;
}

function renderLines(source: HTMLElement, segment: Segment, width: number, fj: FastJustify) {
  const { prepared } = segment;
  const starts = prepared.starts ?? [];
  return fj.breakLines(prepared, width).lines.map((line) => {
    const last = line.end - 1;
    const start = starts[line.start] + (line.startOffset ?? 0);
    const end = starts[last] + (line.endOffset ?? prepared.words[last].length);

    const element = document.createElement("span");
    element.className = line.isHyphenated ? "block whitespace-nowrap after:content-['-']" : "block whitespace-nowrap";
    element.style.wordSpacing = `${line.wordSpacing}px`;
    element.style.letterSpacing = `${line.letterSpacing}px`;
    element.style.marginLeft = `${-line.startHang}px`;
    element.append(cloneBetween(source, segment, start, end));
    return element;
  });
}

/**
 * A blog post paragraph justified with fast-justify (Knuth-Plass line breaking, as in TeX).
 * The server renders it with plain `text-align: justify`; after hydration the source is hidden and
 * replaced with one block per line, re-broken whenever the column width changes.
 */
export function JustifiedParagraph({ children }: { children: React.ReactNode }) {
  const paragraphRef = useRef<HTMLParagraphElement>(null);
  const sourceRef = useRef<HTMLSpanElement>(null);
  const linesRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const paragraph = paragraphRef.current;
    const source = sourceRef.current;
    const lines = linesRef.current;
    if (!paragraph || !source || !lines) return;

    let cancelled = false;
    let frame = 0;
    let observer: ResizeObserver | undefined;

    Promise.all([import("fast-justify"), import("fast-justify/english")])
      .then(([fj, english]) => {
        if (cancelled) return;
        const segments = readSegments(source, fj, english.hyphenate);
        if (!segments?.length) return;

        let lastWidth = 0;
        const layout = () => {
          const width = paragraph.getBoundingClientRect().width;
          if (width <= 0 || width === lastWidth) return;
          lastWidth = width;
          const blocks = segments.flatMap((segment) => renderLines(source, segment, width, fj));
          lines.replaceChildren(...blocks);
          source.hidden = true;
          lines.hidden = false;
        };

        layout();
        observer = new ResizeObserver(() => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(layout);
        });
        observer.observe(paragraph);
      })
      .catch(() => {
        // Keep the server-rendered text-align: justify.
      });

    return () => {
      cancelled = true;
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <p ref={paragraphRef} className="text-justify [font-variant-ligatures:none]">
      <span ref={sourceRef}>{children}</span>
      <span ref={linesRef} hidden />
    </p>
  );
}
