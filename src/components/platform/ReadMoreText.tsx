import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { scriptLang } from "../../lib/script";

// Class names written out whole, so the stylesheet keeps them.
const CLAMP = { 2: "line-clamp-2", 5: "line-clamp-5" } as const;

// A description cut to a few lines (two on a card) so long ones do not push
// the page down. "Read more" appears only when there is more text to show.
export function ReadMoreText({ text, className = "", lines = 2, prose = false }: {
  text: string;
  className?: string;
  lines?: keyof typeof CLAMP;
  /** Body text with its line breaks kept, rather than a card's muted summary. */
  prose?: boolean;
}) {
  const { t } = useTranslation();
  const id = useId();
  const paragraph = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  // Whether the text is cut depends on the card's width, so check again
  // whenever it changes. Opened text is never cut: keep the last answer.
  useEffect(() => {
    const element = paragraph.current;
    if (!element || expanded) return;
    const measure = () => setOverflows(element.scrollHeight > element.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, expanded]);

  return (
    <div className={className}>
      <p
        ref={paragraph}
        id={id}
        lang={scriptLang(text)}
        className={`break-words text-sm leading-relaxed ${prose
          ? "whitespace-pre-line text-neutral-700 dark:text-neutral-300"
          : "text-neutral-600 dark:text-neutral-400"} ${expanded ? "" : CLAMP[lines]}`}
      >
        {text}
      </p>
      {overflows && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded(!expanded)}
          className="mt-1 rounded text-sm font-medium text-primary-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-300"
        >
          {expanded ? t("platform.readMore.less") : t("platform.readMore.more")}
        </button>
      )}
    </div>
  );
}
