import type { Element, ElementContent, Root, RootContent } from "hast";

// Response notes point into the response as it is stored (markdown), not as
// it is rendered, so a change in how markdown looks never moves a note.
// Ranges here are in JavaScript string positions, end excluded; the API
// counts Unicode characters (`toApiOffset`, `fromApiOffset`).
export interface TextRange {
  start: number;
  end: number;
}

export interface Highlight extends TextRange {
  id: string;
}

// The highlight of the words just selected, whose note is not saved yet.
export const DRAFT_HIGHLIGHT = "draft";

export const toApiOffset = (source: string, offset: number) => Array.from(source.slice(0, offset)).length;

export const fromApiOffset = (source: string, offset: number) => {
  let position = 0;
  for (let count = 0; count < offset && position < source.length; count += 1)
    position += source.codePointAt(position)! > 0xffff ? 2 : 1;
  return position;
};

// A quote without its markdown marks, to show beside its note.
export const plainQuote = (quote: string) =>
  quote.replace(/^\s*(?:#{1,6}|>)\s/gm, "").replace(/\*+|`+/g, "").trim();

const ENTITY = /&(?:#\d{1,7}|#x[\da-f]{1,6}|[a-z][\da-z]*);/iy;

// Where each character of a rendered text stands in `source`, between `from`
// and `to`. Markdown drops characters (marks, escapes, quote prefixes), so
// the two are walked together.
const sourceOffsets = (value: string, source: string, from: number, to: number, code: boolean) => {
  const offsets: number[] = [];
  let cursor = from;
  for (const character of value.split("")) {
    if (!code) {
      ENTITY.lastIndex = cursor;
      const entity = source[cursor] === "&" ? ENTITY.exec(source) : null;
      if (entity && (character !== "&" || entity[0] === "&amp;")) {
        offsets.push(cursor);
        cursor += entity[0].length;
        continue;
      }
      if (source[cursor] === "\\" && source[cursor + 1] === character) cursor += 1;
    }
    const found = source.indexOf(character, cursor);
    if (found === -1 || found >= to) {
      offsets.push(Math.min(cursor, to));
    } else {
      offsets.push(found);
      cursor = found + 1;
    }
  }
  return offsets;
};

// The highlight is exactly one line tall (1lh), whatever the font. Left to the
// browser it has the font's own height: too tall with the Tibetan font, where
// it covers words of the next line, and too short with others, where it cuts
// the vowels off. The text keeps its own color, so every stroke stays readable.
const HIGHLIGHT =
  "cursor-pointer bg-transparent py-[0.25em] text-inherit box-decoration-clone bg-linear-to-r from-amber-400/50 to-amber-400/50 bg-[length:100%_1lh] bg-center bg-no-repeat";

interface AnchorOptions {
  source: string;
  highlights: Highlight[];
}

// A rehype plugin for a response that takes notes: every piece of its text
// goes in a <span data-offset> that says where it is in `source`, or in a
// <mark> where it is highlighted.
export const anchorResponseText = ({ source, highlights }: AnchorOptions) => (tree: Root) => {
  const started = new Set<string>();

  const pieces = (value: string, offsets: number[]): Element[] => {
    const at = (index: number) =>
      highlights
        .filter(({ start, end }) => start <= offsets[index] && offsets[index] < end)
        .map(({ id }) => id)
        .join(" ");
    const result: Element[] = [];
    let first = 0;
    for (let index = 1; index <= value.length; index += 1) {
      const ids = at(first);
      if (index < value.length && offsets[index] === offsets[index - 1] + 1 && at(index) === ids) continue;
      // Each note can be reached with the keyboard once, at its first piece.
      const opens = ids.split(" ").some((id) => id && id !== DRAFT_HIGHLIGHT && !started.has(id));
      ids.split(" ").forEach((id) => started.add(id));
      result.push({
        type: "element",
        tagName: ids ? "mark" : "span",
        properties: {
          dataOffset: offsets[first],
          ...(ids && {
            dataNotes: ids,
            className: HIGHLIGHT,
          }),
          ...(opens && { role: "button", tabIndex: 0 }),
        },
        children: [{ type: "text", value: value.slice(first, index) }],
      });
      first = index;
    }
    return result;
  };

  const walk = (parent: Root | Element) => {
    const children: (RootContent | ElementContent)[] = [];
    for (const child of parent.children) {
      if (child.type !== "text") {
        if (child.type === "element") walk(child);
        children.push(child);
        continue;
      }
      const code = parent.type === "element" && parent.tagName === "code";
      const position = child.position ?? (code ? parent.position : undefined);
      let from = position?.start.offset;
      const to = position?.end.offset;
      // Line breaks between blocks are not in the source.
      if (from === undefined || to === undefined || !child.value) {
        children.push(child);
        continue;
      }
      // Past a code block's opening line, e.g. ```python.
      if (code && /^(?:`{3}|~{3})/.test(source.slice(from, to)))
        from = Math.min(to, source.indexOf("\n", from) + 1 || to);
      children.push(...pieces(child.value, sourceOffsets(child.value, source, from, to, code)));
    }
    parent.children = children as typeof parent.children;
  };
  walk(tree);
};

// The part of `range` that is words, with no letter cut apart: a Tibetan
// stack (a letter with those under it and its vowel) is taken whole. Null
// where it is only spaces.
const wholeWords = (source: string, { start, end }: TextRange): TextRange | null => {
  const text = source.slice(start, end);
  if (!text.trim()) return null;
  const range = { start: start + text.length - text.trimStart().length, end: end - text.length + text.trimEnd().length };
  if (typeof Intl.Segmenter !== "function") return range;
  const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(source);
  const last = letters.containing(range.end - 1)!;
  return { start: letters.containing(range.start)!.index, end: last.index + last.segment.length };
};

// What the user has selected of the response rendered in `container` (see
// `anchorResponseText`), or null. A selection that runs out of it is cut
// there.
export const selectedRange = (container: HTMLElement, source: string): TextRange | null => {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) return null;
  if (!container.contains(selection.anchorNode)) return null;
  const selected = selection.getRangeAt(0);
  let start = Infinity;
  let end = -1;
  for (const piece of container.querySelectorAll<HTMLElement>("[data-offset]")) {
    const text = piece.firstChild;
    if (!text || !selected.intersectsNode(text)) continue;
    const from = text === selected.startContainer ? selected.startOffset : 0;
    const to = text === selected.endContainer ? selected.endOffset : (text.textContent ?? "").length;
    if (to <= from) continue;
    const offset = Number(piece.dataset.offset);
    start = Math.min(start, offset + from);
    end = Math.max(end, offset + to);
  }
  return end === -1 ? null : wholeWords(source, { start, end });
};
