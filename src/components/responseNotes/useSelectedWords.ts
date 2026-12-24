import { useEffect, useRef, type RefObject } from "react";
import { selectedRange, type TextRange } from "../../utils/responseText";

// How long a touch selection must stay still before it counts: its handles
// are dragged after the finger is lifted.
const TOUCH_SETTLE_MS = 900;

// Calls `onSelect` when a person has selected words of the text rendered in
// `container` (see `anchorResponseText`), with a mouse, a finger or the
// keyboard. The browser's own selection is removed: a highlight takes over.
export const useSelectedWords = (
  container: RefObject<HTMLElement | null>,
  text: string,
  enabled: boolean,
  onSelect: (range: TextRange, anchor: DOMRect) => void
) => {
  const callback = useRef(onSelect);
  useEffect(() => {
    callback.current = onSelect;
  });
  useEffect(() => {
    if (!enabled) return;
    let touch = false;
    let timer: number | undefined;
    const openSelection = () => {
      const range = container.current && selectedRange(container.current, text);
      if (!range) return;
      const selection = window.getSelection()!;
      const anchor = selection.getRangeAt(0).getBoundingClientRect();
      selection.removeAllRanges();
      callback.current(range, anchor);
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
  }, [container, enabled, text]);
};
