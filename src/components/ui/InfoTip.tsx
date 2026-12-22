// The (i) button (design: docs/designs/2026-12-22-papers-and-tests.md, 1).
// A tap opens one or two sentences (more only for how a number is made) under the line, in the page, so it covers
// nothing and works on a phone. Put it in a parent with "flex flex-wrap
// items-center", next to the words it explains. Never use it for cost, who
// can see something, a missing permission, or what cannot be undone.
import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Info } from "lucide-react";

export function InfoTip({ about, children }: { about: string; children: ReactNode }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button
        type="button"
        aria-label={t("papers.info", { about })}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
        className="-my-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-neutral-500 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-500 aria-expanded:text-primary-700 dark:text-neutral-400 dark:hover:text-primary-300 dark:aria-expanded:text-primary-300"
      >
        <Info size={18} aria-hidden="true" />
      </button>
      <p id={id} hidden={!open} className="mb-2 mt-1 basis-full rounded-lg bg-primary-50 px-3 py-2 text-sm font-normal leading-6 text-neutral-800 dark:bg-primary-950/40 dark:text-neutral-200">
        {children}
      </p>
    </>
  );
}
