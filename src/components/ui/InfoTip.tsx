// The (i) button: the only tooltip of the site (rules: docs/writing-less.md).
// It opens on hover with a mouse, on a tap on a phone, and on focus with a
// keyboard. Put it right after the words it explains, never inside a heading
// or a label. Never use it for cost, who can see something, a missing
// permission, or what cannot be undone: those stay in sight.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Info } from "lucide-react";

/** The space between the bubble and the edge of the screen. */
const EDGE = 8;

export function InfoTip({ about, children, className = "" }: {
  /** What it explains, for screen readers. */
  about: string;
  /** One or two short sentences. */
  children: ReactNode;
  className?: string;
}) {
  const { t } = useTranslation();
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const leaving = useRef(0);
  // "over": open as long as the pointer or the focus is there. "kept": a tap or a click opened it.
  const [open, setOpen] = useState<"" | "over" | "kept">("");
  const [place, setPlace] = useState({ left: 0, top: 0, arrow: 0, above: true });

  const stay = () => { window.clearTimeout(leaving.current); setOpen((now) => now || "over"); };
  // Time to move the pointer from the button to the bubble.
  const leave = () => {
    window.clearTimeout(leaving.current);
    leaving.current = window.setTimeout(() => setOpen((now) => (now === "over" ? "" : now)), 150);
  };
  useEffect(() => () => window.clearTimeout(leaving.current), []);

  const measure = useCallback(() => {
    if (!button.current || !bubble.current) return;
    const at = button.current.getBoundingClientRect();
    const size = bubble.current.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const middle = at.left + at.width / 2;
    const left = Math.max(EDGE, Math.min(middle - size.width / 2, width - size.width - EDGE));
    // The button is larger than its icon, so the bubble may stand a little over it.
    const above = at.top + 6 - size.height >= EDGE;
    setPlace({ left, top: above ? at.top + 6 - size.height : at.bottom - 6, arrow: middle - left, above });
  }, []);
  useLayoutEffect(() => { if (open) measure(); }, [open, children, measure]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      const target = event.target as Node;
      if (!button.current?.contains(target) && !bubble.current?.contains(target)) setOpen("");
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Only the bubble closes, not the menu or the dialog around it.
      event.stopPropagation();
      setOpen("");
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape, true);
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape, true);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [open, measure]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={t("papers.info", { about })}
        aria-describedby={id}
        aria-expanded={Boolean(open)}
        onClick={() => setOpen((now) => (now === "kept" ? "" : "kept"))}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") stay(); }}
        onPointerLeave={leave}
        onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) stay(); }}
        onBlur={(event) => { if (!bubble.current?.contains(event.relatedTarget)) leave(); }}
        className={`-my-3 -mx-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full align-middle text-neutral-500 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-500 aria-expanded:text-primary-700 dark:text-neutral-400 dark:hover:text-primary-300 dark:aria-expanded:text-primary-300 ${className}`}
      >
        <Info size={13} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <span
        ref={bubble}
        id={id}
        role="tooltip"
        hidden={!open}
        onPointerEnter={stay}
        onPointerLeave={leave}
        style={{ left: place.left, top: place.top }}
        className="fixed z-[70] w-max max-w-[min(20rem,calc(100vw-1rem))] whitespace-normal rounded-lg bg-neutral-900 px-3 py-2 text-left font-sans text-sm font-normal normal-case leading-5 tracking-normal text-white shadow-lg [&:lang(bo)]:leading-7 dark:bg-neutral-100 dark:text-neutral-950"
      >
        {children}
        <span aria-hidden="true" style={{ left: place.arrow }}
          className={`absolute size-2.5 -translate-x-1/2 rotate-45 bg-neutral-900 dark:bg-neutral-100 ${place.above ? "-bottom-1" : "-top-1"}`} />
      </span>
    </>
  );
}
