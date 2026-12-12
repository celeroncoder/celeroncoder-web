import { addHyphenation, breakLines, prepare, type Prepared, type Run } from "fast-justify";

/** Inline elements a justified paragraph may hold. Anything else (an image, say) keeps CSS justify. */
const INLINE_TAGS = new Set(["A", "ABBR", "B", "CODE", "DEL", "EM", "I", "INS", "KBD", "MARK", "S", "SPAN", "STRONG", "U"]);

/** A paragraph's text nodes in document order, with `null` for each <br>. */
type Item = Text | null;

/**
 * Columns narrower than this (phones) also break words with TeX's hyphenation patterns, which
 * load only then: wider columns set just as well without them, and they are most of the script.
 */
const HYPHENATE_BELOW = 440;

type Hyphenate = (word: string) => string[];

/** Breaks a word only after the hyphens it already has, as CSS does. */
const atHyphens: Hyphenate = (word) => word.replace(/-(?=.)/g, "-\0").split("\0");

type Segment = {
  plain: Prepared<string>;
  /** `plain` with breaks after the hyphens already in the text. */
  explicit: Prepared<string>;
  /** `plain` with TeX's breaks too, once the column has been narrow enough to need them. */
  hyphenated?: Prepared<string>;
  /** Indexes into the paragraph's items, and where each text node starts in the segment's text. */
  nodes: { item: number; start: number }[];
  length: number;
};

let context: CanvasRenderingContext2D | null = null;

const measure = (text: string, font: string | undefined) => {
  context ??= document.createElement("canvas").getContext("2d");
  if (!context) throw new Error("No canvas");
  context.font = font ?? "";
  return context.measureText(text).width;
};

const fontOf = (element: Element) => {
  const style = getComputedStyle(element);
  return `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
};

/** The paragraph's text nodes and line breaks, or undefined when it holds more than inline text. */
function flatten(root: Node): Item[] | undefined {
  const items: Item[] = [];
  const walk = (parent: Node): boolean => {
    for (const child of Array.from(parent.childNodes)) {
      if (child instanceof Text) items.push(child);
      else if (child instanceof HTMLBRElement) items.push(null);
      else if (child instanceof HTMLElement && INLINE_TAGS.has(child.tagName)) {
        if (!walk(child)) return false;
      } else if (!(child instanceof Comment)) return false;
    }
    return true;
  };
  return walk(root) ? items : undefined;
}

/**
 * Inline code as runs that break where CSS would, at its spaces and after its hyphens, with the
 * box's padding and border on its first and last pieces.
 */
function codeRuns(text: string, font: string, code: HTMLElement): Run<string>[] {
  const style = getComputedStyle(code);
  const startEdge = parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth);
  const endEdge = parseFloat(style.paddingRight) + parseFloat(style.borderRightWidth);
  const pieces = text.replace(/-(?=[^ ])/g, "-\0").split(/( +|\0)/).filter((piece) => piece && piece !== "\0");
  return pieces.map((piece, index): Run<string> => {
    if (piece.startsWith(" ")) return { text: piece, style: font };
    return {
      kind: "unbreakable",
      text: piece,
      style: font,
      startEdge: index === 0 ? startEdge : 0,
      endEdge: index === pieces.length - 1 ? endEdge : 0,
    };
  });
}

/** Splits the paragraph at each <br> and measures every piece once. */
function readSegments(items: Item[]): Segment[] {
  const pieces: { runs: Run<string>[]; nodes: Segment["nodes"]; length: number }[] = [{ runs: [], nodes: [], length: 0 }];
  items.forEach((node, item) => {
    if (!node) {
      pieces.push({ runs: [], nodes: [], length: 0 });
      return;
    }
    const element = node.parentElement;
    if (!node.data || !element) return;
    const piece = pieces[pieces.length - 1];
    const font = fontOf(element);
    const code = element.closest("code");
    piece.runs.push(...(code && code.childNodes.length === 1 ? codeRuns(node.data, font, code) : [{ text: node.data, style: font }]));
    piece.nodes.push({ item, start: piece.length });
    piece.length += node.data.length;
  });

  return pieces
    .filter((piece) => piece.runs.some((run) => run.text.trim()))
    .map((piece) => {
      const plain = prepare(piece.runs, measure);
      return { plain, explicit: addHyphenation(plain, atHyphens, measure), nodes: piece.nodes, length: piece.length };
    });
}

const OUTSIDE = -2;
const GAP = -1;

/**
 * Sets one segment's lines in place. Each line's text is wrapped in spans with its spacing, and
 * the paragraph doesn't wrap except at a span with `white-space: normal` between lines: the
 * space between words, or a soft hyphen (U+00AD) where a word breaks. Links and other inline
 * elements stay whole, and the browser draws the hyphen as part of the text. The soft hyphen's
 * span holds the next line's first piece too, since Firefox and Safari only break at it when the
 * text on both sides of it is inside that span.
 */
function setSegment(items: Item[], segment: Segment, width: number, hyphenate: Hyphenate | undefined) {
  const prepared = hyphenate ? (segment.hyphenated ??= addHyphenation(segment.plain, hyphenate, measure)) : segment.explicit;
  const starts = prepared.starts ?? [];
  const { lines } = breakLines(prepared, width);

  const owner = new Int32Array(segment.length).fill(OUTSIDE);
  const breaks = new Map<number, string>();
  lines.forEach((line, index) => {
    const last = line.end - 1;
    const start = starts[line.start] + (line.startOffset ?? 0);
    const end = starts[last] + (line.endOffset ?? prepared.words[last].length);
    owner.fill(index, start, end);
    const next = lines[index + 1];
    if (!next) return;
    const nextStart = starts[next.start] + (next.startOffset ?? 0);
    if (nextStart > end) owner.fill(GAP, end, nextStart);
    else breaks.set(nextStart, line.isHyphenated ? "\u00ad" : "\u200b");
  });

  const breakSpan = (text: string) => {
    const span = document.createElement("span");
    span.style.whiteSpace = "normal";
    span.textContent = text;
    return span;
  };

  for (const { item, start } of segment.nodes) {
    const node = items[item];
    if (!node) continue;
    const text = node.data;
    const parts: (Node | string)[] = [];
    let from = 0;
    while (from < text.length) {
      const who = owner[start + from];
      let to = from + 1;
      while (to < text.length && owner[start + to] === who) to++;
      const slice = text.slice(from, to);
      if (who === OUTSIDE) parts.push(slice);
      else if (who === GAP) parts.push(breakSpan(slice));
      else {
        const line = lines[who];
        const span = document.createElement("span");
        span.style.whiteSpace = "nowrap";
        span.style.wordSpacing = `${line.wordSpacing}px`;
        span.style.letterSpacing = `${line.letterSpacing}px`;
        const lineStart = starts[line.start] + (line.startOffset ?? 0);
        if (line.startHang && start + from === lineStart) span.style.marginLeft = `${-line.startHang}px`;
        span.textContent = slice;
        const brk = breaks.get(start + from);
        if (brk) {
          const wrapper = breakSpan(brk);
          wrapper.append(span);
          parts.push(wrapper);
        } else parts.push(span);
      }
      from = to;
    }
    node.replaceWith(...parts);
  }
}

type Paragraph = { element: HTMLElement; pristine: Node; segments: Segment[] };

function readParagraph(element: HTMLElement): Paragraph | undefined {
  const items = flatten(element);
  if (!items) return undefined;
  const segments = readSegments(items);
  if (!segments.length) return undefined;
  return { element, pristine: element.cloneNode(true), segments };
}

function setParagraph({ element, pristine, segments }: Paragraph, width: number, hyphenate: Hyphenate | undefined) {
  const copy = pristine.cloneNode(true);
  const items = flatten(copy);
  if (!items) return;
  for (const segment of segments) setSegment(items, segment, width, hyphenate);
  element.style.whiteSpace = "nowrap";
  element.replaceChildren(...Array.from(copy.childNodes));
}

/** Puts back the paragraph's original markup, which CSS justifies and wraps. */
function restoreParagraph({ element, pristine }: Paragraph) {
  element.style.whiteSpace = "";
  element.replaceChildren(...Array.from(pristine.cloneNode(true).childNodes));
}

/** Reads every paragraph that holds only inline text; the rest keep CSS justify. */
function readParagraphs(elements: HTMLElement[]) {
  const paragraphs: Paragraph[] = [];
  for (const element of elements) {
    try {
      const paragraph = readParagraph(element);
      if (paragraph) paragraphs.push(paragraph);
    } catch {
      // Keep CSS justify for this paragraph.
    }
  }
  return paragraphs;
}

/**
 * Justifies the paragraphs directly inside `container` with fast-justify (Knuth-Plass line
 * breaking, as in TeX), and sets them again whenever the column width changes. When the text size
 * changes (text-only zoom, a minimum font size), it measures the words again first. A paragraph
 * that fails keeps its original markup and the CSS `text-align: justify` it was served with.
 */
export function justifyParagraphs(container: HTMLElement) {
  let paragraphs = readParagraphs(Array.from(container.querySelectorAll<HTMLElement>(":scope > p")));
  if (!paragraphs.length) return;

  const textSize = () => getComputedStyle(container).fontSize;
  let lastTextSize = textSize();
  let lastWidth = 0;
  let hyphenate: Hyphenate | undefined;
  let patterns: "loading" | "settled" | undefined;

  const layout = () => {
    if (textSize() !== lastTextSize) {
      lastTextSize = textSize();
      lastWidth = 0;
      for (const paragraph of paragraphs) restoreParagraph(paragraph);
      paragraphs = readParagraphs(paragraphs.map((paragraph) => paragraph.element));
    }
    if (!paragraphs.length) return;
    const width = paragraphs[0].element.getBoundingClientRect().width;
    if (width <= 0 || width === lastWidth) return;
    const isNarrow = width < HYPHENATE_BELOW;
    if (isNarrow && patterns !== "settled") {
      // Leave CSS to wrap the paragraphs until the patterns arrive, then set them with the
      // patterns, or without them if they don't load.
      if (lastWidth) {
        lastWidth = 0;
        for (const paragraph of paragraphs) restoreParagraph(paragraph);
      }
      if (!patterns) {
        patterns = "loading";
        import("fast-justify/english")
          .then((english) => (hyphenate = english.hyphenate))
          .catch(() => undefined)
          .then(() => {
            patterns = "settled";
            layout();
          });
      }
      return;
    }
    lastWidth = width;
    for (const paragraph of paragraphs) {
      try {
        setParagraph(paragraph, width, isNarrow ? hyphenate : undefined);
      } catch {
        restoreParagraph(paragraph);
      }
    }
  };

  layout();
  let frame = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(layout);
  }).observe(container);
}
