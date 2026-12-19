import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { scriptLang } from "../../lib/script";

// A card's description, cut to two lines so long ones do not make the card
// taller. "Read more" appears only when there is more text to show.
export function ReadMoreText({ text, className = "" }: { text: string; className?: string }) {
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
        className={`break-words text-sm leading-relaxed text-neutral-600 dark:text-neutral-400 ${expanded ? "" : "line-clamp-2"}`}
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
