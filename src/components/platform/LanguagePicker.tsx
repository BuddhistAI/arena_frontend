import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, Search } from "lucide-react";
import { foldName } from "./termNames";

export interface PickableLanguage {
  code: string;
  label: string;
}

export interface LanguageCounts {
  /** How many tests have results in each language, by its code. */
  tests: Map<string, number>;
  /** How many tests with results do not state their language. */
  unstated: number;
}

const englishNames = new Intl.DisplayNames(["en"], { type: "language", fallback: "none" });
const englishName = (code: string) => {
  try {
    return englishNames.of(code) ?? "";
  } catch {
    return ""; // Not a language code.
  }
};

/**
 * A language inside a title, as a button that opens a list with a search:
 * first the languages with results, then the others (design:
 * docs/designs/2026-12-22-language-in-the-title.md). Arrow keys move, Enter
 * chooses, Escape closes.
 */
export function LanguagePicker({ id, label, value, languages, counts, narrowed = false, note, seeOthers = false, onChange }: {
  id: string;
  /** What the button does; it starts with the language as it is shown. */
  label: (language: string) => string;
  /** "" for all languages. */
  value: string;
  languages: PickableLanguage[];
  /** Without them the list has no groups: not all tests are known. */
  counts?: LanguageCounts;
  /** A filter, or another language, decides too which tests count. */
  narrowed?: boolean;
  /** What the numbers count, in words. */
  note?: string;
  /** The tests without a stated language stand under "Other results". */
  seeOthers?: boolean;
  onChange: (code: string) => void;
}) {
  const { t } = useTranslation();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const shownName = value ? languages.find(({ code }) => code === value)?.label ?? value : t("site.find.heading.all");
  const wanted = foldName(query);
  const found = languages.filter(({ code, label: name }) =>
    !wanted || [name, englishName(code), code].some((text) => foldName(text).includes(wanted)));
  const testsOf = (code: string) => counts?.tests.get(code) ?? 0;
  const withResults = found.filter(({ code }) => testsOf(code)).sort((a, b) => testsOf(b.code) - testsOf(a.code));
  const others = found.filter(({ code }) => !testsOf(code));
  const all = wanted ? [] : [{ code: "", label: t("site.find.picker.all") }];
  const options = [...all, ...withResults, ...others];

  // The list stays on the screen, wherever the language stands in the line.
  // Only then does its field get the focus: the browser would move the page to it.
  useLayoutEffect(() => {
    if (!open || !button.current || !panel.current) return;
    const left = button.current.getBoundingClientRect().left;
    const most = document.documentElement.clientWidth - panel.current.offsetWidth - 16;
    panel.current.style.left = `${Math.min(0, Math.max(16, most) - left)}px`;
    field.current?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    if (open) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView?.({ block: "nearest" });
  }, [active, open]);

  function show() {
    setQuery("");
    setActive(Math.max(0, [...all, ...withResults, ...others].findIndex(({ code }) => code === value)));
    setOpen(true);
  }
  function close() {
    setOpen(false);
    button.current?.focus();
  }
  function choose(code: string) {
    close();
    onChange(code);
  }
  function onKeyDown(event: KeyboardEvent) {
    const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (move) setActive(Math.min(options.length - 1, Math.max(0, active + move)));
    else if (event.key === "Enter") { if (options[active]) choose(options[active].code); }
    else if (event.key === "Escape") close();
    else return;
    event.preventDefault();
  }

  const option = ({ code, label: name }: PickableLanguage) => {
    const index = options.findIndex((other) => other.code === code);
    const tests = testsOf(code);
    return (
      <div key={code || "all"} id={`${listId}-${index}`} data-index={index} role="option" aria-selected={code === value}
        // Before the field loses the focus, which closes the list.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => choose(code)} onMouseMove={() => setActive(index)}
        className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm ${index === active ? "bg-primary-50 dark:bg-primary-950/50" : ""}`}>
        <Check size={16} aria-hidden="true" className={`shrink-0 text-primary-600 dark:text-primary-300 ${code === value ? "" : "invisible"}`} />
        <span className={`min-w-0 flex-1 break-words ${code === value ? "font-semibold" : ""}`}>{name}</span>
        {tests > 0 && <span className="shrink-0 text-xs text-neutral-600 dark:text-neutral-400">{t("site.find.picker.count", { count: tests })}</span>}
      </div>
    );
  };
  const heading = "px-3 pb-1 pt-3 text-xs font-semibold text-neutral-600 dark:text-neutral-400";

  return (
    <span className="relative inline-block max-w-full align-baseline"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button ref={button} id={id} type="button" aria-label={label(shownName)} aria-haspopup="listbox" aria-expanded={open} value={value}
        onClick={() => (open ? setOpen(false) : show())}
        className="relative max-w-full rounded text-left text-primary-700 underline decoration-2 underline-offset-4 after:absolute after:-inset-y-1.5 after:inset-x-0 hover:text-primary-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500 [&:lang(bo)]:underline-offset-8 dark:text-primary-300 dark:hover:text-primary-100">
        {shownName}
        <ChevronDown size={18} aria-hidden="true" className={`ml-0.5 inline-block align-middle ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div ref={panel}
          className="absolute top-full z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-neutral-200 bg-white p-2 font-sans text-base font-normal tracking-normal text-neutral-900 shadow-lg dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">
          <div className="relative">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input type="text" role="combobox" ref={field} autoComplete="off" aria-label={t("site.find.picker.search")} placeholder={t("site.find.picker.search")}
              aria-expanded="true" aria-controls={listId} aria-autocomplete="list" aria-activedescendant={options[active] ? `${listId}-${active}` : undefined}
              value={query} onKeyDown={onKeyDown}
              onChange={(event) => { setQuery(event.target.value); setActive(0); }}
              className="min-h-11 w-full rounded-md border border-neutral-300 bg-white pl-9 pr-3 text-base focus-visible:outline-2 focus-visible:outline-primary-500 dark:border-neutral-600 dark:bg-neutral-800" />
          </div>
          <div ref={list} className="mt-1 max-h-72 overflow-y-auto">
            {note && !wanted && <p className="px-3 pt-2 text-xs leading-5 text-neutral-600 dark:text-neutral-400">{note}</p>}
            <div id={listId} role="listbox" aria-label={label(shownName)}>
              {all.map(option)}
              {withResults.length > 0 && (
                <div role="group" aria-labelledby={`${listId}-with`}>
                  <p id={`${listId}-with`} className={heading}>{t("site.find.picker.with")}</p>
                  {withResults.map(option)}
                </div>
              )}
              {!counts ? others.map(option) : others.length > 0 && (
                <div role="group" aria-labelledby={`${listId}-without`}>
                  <p id={`${listId}-without`} className={heading}>{t(narrowed ? "site.find.picker.withoutHere" : "site.find.picker.without")}</p>
                  {counts.unstated > 0 && !wanted && (
                    <p className="px-3 pb-1 text-xs leading-5 text-neutral-600 dark:text-neutral-400">
                      {t("site.find.picker.unstated", { count: counts.unstated })}{seeOthers && ` ${t("site.find.picker.under")}`}
                    </p>
                  )}
                  {others.map(option)}
                </div>
              )}
            </div>
            {!options.length && <p role="status" className="px-3 py-3 text-sm">{t("site.find.picker.none")}</p>}
          </div>
        </div>
      )}
    </span>
  );
}
