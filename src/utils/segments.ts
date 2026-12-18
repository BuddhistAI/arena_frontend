import type { Element, ElementContent, Root, RootContent, Text } from "hast";
import i18n from "i18next";

const TIBETAN_CHARACTERS = /[ༀ-࿿]/g;
// The tags a segmentation may add around instructions and colophons.
const SEGMENT_TAG = /<\/?(?:small|span)[^>]*>/g;
const SMALL_TAG = /(<\/?small>)/;

// A piece of `source` as written, with where it stands there, which notes
// on the response need (see `anchorResponseText`).
const piece = (source: string, start: number, end: number): Text => ({
  type: "text",
  value: source.slice(start, end),
  position: {
    start: { line: 1, column: 1, offset: start },
    end: { line: 1, column: 1, offset: end },
  },
});

// Where each segment of `source` starts and ends: blank lines divide them.
const segmentsOf = (source: string) => {
  const segments: { start: number; end: number }[] = [];
  let open = false;
  let offset = 0;
  for (const line of source.split("\n")) {
    const end = offset + line.trimEnd().length;
    if (!line.trim()) open = false;
    else if (open) segments[segments.length - 1].end = end;
    else {
      segments.push({ start: offset, end });
      open = true;
    }
    offset += line.length + 1;
  }
  return segments;
};

// One segment's text, with what is in <small> set smaller.
const segmentText = (source: string, start: number, end: number): ElementContent[] => {
  const children: ElementContent[] = [];
  let small = false;
  let offset = start;
  for (const part of source.slice(start, end).split(SMALL_TAG)) {
    if (SMALL_TAG.test(part)) small = part === "<small>";
    else if (part) {
      const text = piece(source, offset, offset + part.length);
      children.push(
        small
          ? { type: "element", tagName: "small", properties: { className: "text-[0.8em] text-neutral-600 dark:text-neutral-400" }, children: [text] }
          : text
      );
    }
    offset += part.length;
  }
  return children;
};

// A rehype plugin that shows a segmentation as it was written: its segments
// numbered, and every line break kept, which markdown would join.
export const showSegments = ({ source }: { source: string }) => (tree: Root) => {
  tree.children = segmentsOf(source).map(
    ({ start, end }, index): RootContent => {
      const number: Element = {
        type: "element",
        tagName: "span",
        properties: {
          ariaHidden: "true",
          className: "w-6 shrink-0 select-none text-right font-sans text-xs leading-[inherit] tabular-nums text-neutral-500 dark:text-neutral-400",
        },
        children: [{ type: "text", value: String(index + 1) }],
      };
      return {
        type: "element",
        tagName: "div",
        properties: {
          role: "group",
          ariaLabel: i18n.t("pages.segmentLabel", { number: index + 1 }),
          className: "flex items-baseline gap-3 border-t border-neutral-200 py-2 first:border-t-0 dark:border-neutral-700",
        },
        children: [
          number,
          {
            type: "element",
            tagName: "div",
            properties: { className: "min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere]" },
            children: segmentText(source, start, end),
          },
        ],
      };
    }
  );
};

const tibetanOf = (text: string) =>
  (text.replace(SEGMENT_TAG, "").replace(/༌/g, "་").match(TIBETAN_CHARACTERS) ?? []).join("");

export type TextCheck = { kept: true } | { kept: false; expected: string; found: string };

const AROUND = 20;

// Whether a segmentation has exactly the Tibetan of its passage: spaces,
// line breaks and <small> may change, letters may not. Null where the
// passage is not Tibetan. The same comparison as the segmentation skill's
// no-loss check.
export const checkText = (passage: string, segmentation: string): TextCheck | null => {
  const expected = tibetanOf(passage);
  if (!expected) return null;
  const found = tibetanOf(segmentation);
  if (expected === found) return { kept: true };
  let at = 0;
  while (at < expected.length && expected[at] === found[at]) at += 1;
  const around = (text: string) => text.slice(Math.max(0, at - AROUND), at + AROUND);
  return { kept: false, expected: around(expected), found: around(found) };
};
