import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ResponseNote, ResponseVersion } from "../../types/battle";
import {
  anchorResponseText,
  DRAFT_HIGHLIGHT,
  fromApiOffset,
  selectedRange,
  toApiOffset,
  type Highlight,
  type TextRange,
} from "../../utils/responseText";
import { TIBETAN } from "../ExpandedResponse";
import MarkdownText from "../MarkdownText";
import NoteBox from "./NoteBox";
import NotesList from "./NotesList";

// How long a touch selection must stay still before the note box opens: its
// handles are dragged after the finger is lifted.
const TOUCH_SETTLE_MS = 900;

// The highlight that is colored at a point. Elements cannot tell: with the
// Tibetan font a word's box is twice as tall as its line and lies over the
// next one, while the color is one line tall, in the middle of the box.
const markAt = (container: HTMLElement, x: number, y: number) =>
  [...container.querySelectorAll<HTMLElement>("mark[data-notes]")].find((mark) => {
    const half = parseFloat(getComputedStyle(mark).lineHeight) / 2;
    return [...mark.getClientRects()].some(
      (box) => x >= box.left && x <= box.right && Math.abs(y - (box.top + box.bottom) / 2) <= half
    );
  });

// What the evaluator may do with notes; left out for admins, who read them.
export interface NoteWriting {
  battleId: string;
  // Whether the Battle is ready: notes can be added and deleted. Once it is
  // voted on they can only be updated.
  open: boolean;
  // Whether a note box holds something unsaved: no other one opens then.
  unsaved: boolean;
  onUnsaved: (unsaved: boolean) => void;
}

interface NotedResponseProps {
  label: string;
  text: string;
  side: "a" | "b";
  version: ResponseVersion;
  // Whether it is a segmentation, shown segment by segment.
  segmented?: boolean;
  // Every note on the Battle.
  notes: ResponseNote[];
  writing?: NoteWriting;
  // Of the text, which scrolls; the notes are listed under it.
  className: string;
  listClassName: string;
}

type OpenBox = { anchor: DOMRect } & ({ range: TextRange } | { noteId: string });

// One version of a response, with the evaluator's notes on it highlighted.
// Selecting words opens a box to write a note on them; a click on a
// highlight, or on a note in the list, opens that note.
const NotedResponse = ({ label, text, side, version, segmented, notes, writing, className, listClassName }: NotedResponseProps) => {
  const { t } = useTranslation();
  const textRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<OpenBox | null>(null);
  const close = useCallback(() => setBox(null), []);
  const onSide = notes.filter((note) => note.side === side);
  const shown = onSide.filter((note) => note.version === version);
  const elsewhere = onSide.length - shown.length;
  const draft = box && "range" in box ? box.range : null;
  const opened = box && "noteId" in box ? shown.find((note) => note.id === box.noteId) : undefined;

  const highlights: Highlight[] = shown.map((note) => ({
    id: note.id,
    start: fromApiOffset(text, note.start_offset),
    end: fromApiOffset(text, note.end_offset),
  }));
  if (draft) highlights.push({ id: DRAFT_HIGHLIGHT, ...draft });
  // The text is only rendered again when a highlight changes.
  const highlightsKey = JSON.stringify(highlights);
  const rendered = useMemo(
    () => (
      <MarkdownText
        text={text}
        segmented={segmented}
        rehypePlugins={[[anchorResponseText, { source: text, highlights: JSON.parse(highlightsKey) }]]}
      />
    ),
    [text, segmented, highlightsKey]
  );

  const unsaved = writing?.unsaved ?? false;
  const canAdd = writing !== undefined && writing.open && !unsaved;
  useEffect(() => {
    if (!canAdd) return;
    let touch = false;
    let timer: number | undefined;
    const openSelection = () => {
      const range = textRef.current && selectedRange(textRef.current, text);
      if (!range) return;
      const selection = window.getSelection()!;
      const anchor = selection.getRangeAt(0).getBoundingClientRect();
      // The draft highlight takes over from the browser's.
      selection.removeAllRanges();
      setBox({ range, anchor });
    };
    const onPointerDown = (event: PointerEvent) => {
      touch = event.pointerType === "touch";
    };
    const later = (delay: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(openSelection, delay);
    };
    // The browser settles the selection just after the mouse is released.
    const onMouseUp = () => !touch && later(0);
    const onSelectionChange = () => touch && later(TOUCH_SETTLE_MS);
    // Shift and the arrow keys select too.
    const onKeyUp = (event: KeyboardEvent) => event.key === "Shift" && later(0);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("mouseup", onMouseUp);
    document.addEventListener("selectionchange", onSelectionChange);
    document.addEventListener("keyup", onKeyUp);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("selectionchange", onSelectionChange);
      document.removeEventListener("keyup", onKeyUp);
    };
  }, [canAdd, text]);

  // Opens the note highlighted by `mark`; where several overlap, the shortest.
  const openAt = (mark: HTMLElement | null | undefined) => {
    if (!mark || unsaved) return false;
    const ids = mark.dataset.notes!.split(" ");
    const [hit] = highlights
      .filter(({ id }) => id !== DRAFT_HIGHLIGHT && ids.includes(id))
      .sort((x, y) => x.end - x.start - (y.end - y.start));
    if (!hit) return false;
    setBox({ noteId: hit.id, anchor: mark.getBoundingClientRect() });
    return true;
  };

  return (
    <>
      <div
        ref={textRef}
        lang={TIBETAN.test(text) ? "bo" : undefined}
        className={className}
        onClick={(event) => {
          if (window.getSelection()?.isCollapsed === false) return;
          // A click without a pointer (assistive technology) has no position.
          openAt(
            event.detail > 0
              ? markAt(event.currentTarget, event.clientX, event.clientY)
              : (event.target as Element).closest<HTMLElement>("mark[data-notes]")
          );
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          if (openAt((event.target as Element).closest<HTMLElement>("mark[data-notes]"))) event.preventDefault();
        }}
      >
        {rendered}
      </div>
      {onSide.length > 0 && (
        <div className={listClassName}>
          <NotesList
            label={label}
            notes={shown}
            onOpen={(note, anchor) => !unsaved && setBox({ noteId: note.id, anchor })}
          />
          {elsewhere > 0 && (
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {t("arena.responseNote.elsewhere", {
                count: elsewhere,
                language: t(version === "original" ? "arena.battlePage.tibetan" : "arena.battlePage.english"),
              })}
            </p>
          )}
        </div>
      )}
      {box && (draft || opened) && (
        <NoteBox
          key={opened?.id ?? `${draft!.start}-${draft!.end}`}
          label={label}
          quote={opened?.quote ?? text.slice(draft!.start, draft!.end)}
          anchor={box.anchor}
          onClose={close}
          note={opened}
          selection={
            draft
              ? {
                  side,
                  version,
                  start_offset: toApiOffset(text, draft.start),
                  end_offset: toApiOffset(text, draft.end),
                }
              : undefined
          }
          battleId={writing?.battleId}
          open={writing?.open}
          onUnsaved={writing?.onUnsaved}
        />
      )}
    </>
  );
};

export default NotedResponse;
