import { foldName, knownNames, tagLabel, termSearchText } from "./termNames";
import type { TermNames } from "../../types/platform";
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Code2,
  Cpu,
  LayoutGrid,
  LoaderCircle,
  Search,
  SlidersHorizontal,
  Tag,
  Users,
  X,
} from "lucide-react";
import { platformStyles as s } from "./platformStyles";
import type {
  EvaluationMethod,
  EvaluationMethodFilter,
  PlatformOptions,
  ScopeSelection,
} from "../../types/platform";
import { languageChoices, methodLabel, platformLanguageName, sentenceGap } from "./platformUtils";
import { scriptLang } from "../../lib/script";

export function PlatformPage({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`page-frame mx-auto w-full max-w-6xl px-4 pt-3 pb-8 text-neutral-900 sm:px-6 sm:pt-5 lg:px-8 lg:pt-8 dark:text-neutral-100 ${className}`}
    >
      {children}
    </div>
  );
}

export function PageHeading({
  title,
  description,
  more,
  action,
  eyebrow,
  gold = false,
}: {
  title: string;
  description?: string;
  /** More of the description (text, links), shown from 640 px wide. */
  more?: ReactNode;
  action?: ReactNode;
  eyebrow?: string;
  /** The eyebrow in gold, the color of "Improve AI". */
  gold?: boolean;
}) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className={action ? "max-w-2xl" : "max-w-full"}>
        {eyebrow && (
          <p className={`mb-2 text-xs font-semibold uppercase tracking-widest ${gold ? "text-saffron-800 dark:text-saffron-300" : "text-primary-600 dark:text-primary-400"}`}>
            {eyebrow}
          </p>
        )}
        <h1 lang={scriptLang(title)} className="text-2xl font-semibold tracking-tight sm:text-3xl xl:text-4xl">
          {title}
        </h1>
        {description && (
          <p lang={scriptLang(description)} className="mt-3 max-w-2xl text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
            {description}
            {more && <span className="hidden sm:inline">{sentenceGap(description)}{more}</span>}
          </p>
        )}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </header>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <section className={`${s.card} px-5 py-12 text-center sm:px-10`}>
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-600 dark:bg-primary-900/50 dark:text-primary-300">
        {icon ?? <Search size={23} aria-hidden="true" />}
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && (
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {action}
        </div>
      )}
    </section>
  );
}

export function QueryState({
  loading,
  error,
  onRetry,
  children,
}: {
  loading: boolean;
  error?: unknown;
  onRetry?: () => void;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  if (loading)
    return (
      <div
        role="status"
        className={`${s.card} flex min-h-40 items-center justify-center gap-3 p-8 text-sm text-neutral-600 dark:text-neutral-400`}
      >
        <LoaderCircle className="animate-spin" size={20} aria-hidden="true" />
        {t("platform.state.loading")}
      </div>
    );
  if (error)
    return (
      <div
        role="alert"
        className={`${s.card} flex flex-col gap-3 p-6 sm:flex-row sm:items-center`}
      >
        <AlertCircle
          className="shrink-0 text-red-600 dark:text-red-400"
          aria-hidden="true"
        />
        <div className="flex-1">
          <h2 className="font-semibold">{t("platform.state.loadFailed")}</h2>
          <p className={`${s.muted} mt-1`}>
            {error instanceof Error ? error.message : t("platform.state.pleaseTryAgain")}
          </p>
        </div>
        {onRetry && (
          <button type="button" className={s.secondaryButton} onClick={onRetry}>
            {t("platform.state.tryAgain")}
          </button>
        )}
      </div>
    );
  return <>{children}</>;
}

export function MethodIcon({
  method,
  size = 17,
}: {
  method: EvaluationMethod;
  size?: number;
}) {
  const Icon = method === "human" ? Users : method === "ai" ? Cpu : Code2;
  return <Icon size={size} aria-hidden="true" />;
}

type MethodTabsProps =
  | {
      includeAll: true;
      /** Only these ways of grading; all three by default. */
      only?: EvaluationMethod[];
      value: EvaluationMethodFilter;
      onChange: (method: EvaluationMethodFilter) => void;
      counts?: Partial<Record<EvaluationMethodFilter, number>>;
    }
  | {
      includeAll?: false;
      value: EvaluationMethod;
      onChange: (method: EvaluationMethod) => void;
      counts?: Partial<Record<EvaluationMethod, number>>;
    };

export function MethodTabs(props: MethodTabsProps) {
  const { t } = useTranslation();
  const { value } = props;
  const methods: EvaluationMethodFilter[] = props.includeAll
    ? ["all", ...(props.only ?? ["human", "ai", "script"] as const)]
    : ["human", "ai", "script"];

  function select(method: EvaluationMethodFilter) {
    if (props.includeAll) props.onChange(method);
    else if (method !== "all") props.onChange(method);
  }

  return (
    <div
      className={`mb-3 grid gap-1 sm:mb-5 ${props.includeAll ? `${props.only ? "grid-cols-3" : "grid-cols-[auto_1fr_1fr_1fr] sm:grid-cols-4"}` : "grid-cols-3"} rounded-xl border border-neutral-200 bg-neutral-100/70 p-1 dark:border-neutral-700 dark:bg-neutral-800`}
      role="group"
      aria-label={t("platform.methods.tabsLabel")}
    >
      {methods.map((method) => {
        const count = method === "all"
          ? props.includeAll ? props.counts?.all : undefined
          : props.counts?.[method];
        return (
        <button
          key={method}
          type="button"
          aria-pressed={value === method}
          onClick={() => select(method)}
          className={`flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-xs sm:gap-2 sm:px-3 sm:py-2 sm:text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${value === method ? "bg-white text-primary-700 shadow-sm dark:bg-neutral-900 dark:text-primary-300" : "text-neutral-600 hover:bg-white/60 dark:text-neutral-400 dark:hover:bg-neutral-900/50"}`}
        >
          <span className="hidden sm:inline-flex">{method === "all"
            ? <LayoutGrid size={17} aria-hidden="true" />
            : <MethodIcon method={method} />}</span>
          {method === "all" ? t("platform.methods.all") : methodLabel(method)}
          {count !== undefined && (
            <span className="rounded-full bg-neutral-100 px-1.5 text-xs text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
              {count}
            </span>
          )}
        </button>
        );
      })}
    </div>
  );
}

export function ContextTagPicker({
  value,
  options,
  onChange,
  allowCustom = false,
  label,
  disabled = false,
  names,
}: {
  value: string[];
  options: string[];
  onChange: (tags: string[]) => void;
  allowCustom?: boolean;
  label?: string;
  disabled?: boolean;
  /** Names of tags not in the options yet, such as ones just added. */
  names?: Record<string, TermNames>;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  // Shown and searched by their names in every UI language.
  const namesOf = (tag: string) => names?.[tag] ?? knownNames("tag", tag);
  const labelOf = (tag: string) => tagLabel(tag, namesOf(tag));
  const tags = [...new Set([...options, ...value])].sort((a, b) =>
    labelOf(a).localeCompare(labelOf(b)),
  );
  const wanted = foldName(query);
  const visible = tags.filter((tag) => foldName(termSearchText(tag, namesOf(tag))).includes(wanted));
  const proposedTag = query.replace(/\s+/g, " ").trim();
  const canAdd =
    allowCustom &&
    proposedTag.length > 0 &&
    proposedTag.length <= 80 &&
    !tags.some((tag) =>
      [tag, ...Object.values(namesOf(tag) ?? {})].some((name) => foldName(name ?? "") === wanted),
    );

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function toggle(tag: string) {
    onChange(
      value.includes(tag)
        ? value.filter((selected) => selected !== tag)
        : [...value, tag],
    );
  }

  function addTag() {
    if (!canAdd) return;
    onChange([...value, proposedTag]);
    setQuery("");
    search.current?.focus();
  }

  return (
    <div ref={root} className="relative min-w-0">
      <label className={s.label} htmlFor={`${id}-trigger`}>
        {label ?? t("platform.filters.context")}
      </label>
      <button
        ref={trigger}
        id={`${id}-trigger`}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen(!open)}
        className={`${s.input} flex min-h-11 items-center gap-2 text-left`}
      >
        <Tag
          size={17}
          className="shrink-0 text-neutral-500"
          aria-hidden="true"
        />
        <span
          className={`flex-1 truncate ${value.length ? "" : "text-neutral-500"}`}
        >
          {value.length
            ? t("platform.filters.tagCount", { count: value.length })
            : <Trans i18nKey="platform.filters.addTags" components={{ sr: <span className="sr-only" /> }} />}
        </span>
        <ChevronDown
          size={17}
          className={`shrink-0 text-neutral-500 transition ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          id={`${id}-panel`}
          className="absolute right-0 z-30 mt-2 w-[calc(100vw-5rem)] max-w-[calc(100vw-3rem)] rounded-xl border border-neutral-200 bg-white p-4 shadow-xl sm:w-96 dark:border-neutral-700 dark:bg-neutral-900"
        >
          <div className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-3.5 text-neutral-500"
              aria-hidden="true"
            />
            <input
              ref={search}
              type="search"
              aria-label={t("platform.filters.searchTags")}
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && canAdd) {
                  event.preventDefault();
                  addTag();
                }
              }}
              placeholder={t("platform.filters.searchTagsPlaceholder")}
              className={`${s.input} pl-9 text-sm`}
            />
          </div>
          <div
            className="mt-3 flex max-h-64 flex-wrap content-start gap-2 overflow-y-auto py-1"
            role="group"
            aria-label={t("platform.filters.selectTags")}
          >
            {visible.map((tag) => {
              const selected = value.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggle(tag)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${selected ? "border-primary-500 bg-primary-50 text-primary-700 dark:border-primary-400 dark:bg-primary-900/50 dark:text-primary-300" : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-primary-300 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"}`}
                >
                  {selected && <Check size={14} aria-hidden="true" />}
                  {labelOf(tag)}
                </button>
              );
            })}
            {!visible.length && !canAdd && (
              <p className={`${s.muted} px-1 py-2`}>
                {query
                  ? t("platform.filters.noMatchingTags")
                  : t("platform.filters.noTags")}
              </p>
            )}
            {canAdd && (
              <button
                type="button"
                onClick={addTag}
                className={`${s.textButton} !px-2 !py-1.5`}
              >
                {t("platform.filters.addTag", { tag: proposedTag })}
              </button>
            )}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-3 dark:border-neutral-700">
            <button
              type="button"
              disabled={!value.length}
              onClick={() => onChange([])}
              className={`${s.textButton} !px-2 !py-1`}
            >
              {t("platform.filters.clearTags")}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
              className={`${s.secondaryButton} !px-3 !py-1.5`}
            >
              {t("platform.filters.done")}
            </button>
          </div>
        </div>
      )}
      {value.length > 0 && (
        <div
          className="mt-2 flex flex-wrap gap-1.5"
          aria-label={t("platform.filters.selectedTags")}
        >
          {value.map((tag) => (
            <button
              type="button"
              key={tag}
              disabled={disabled}
              onClick={() => toggle(tag)}
              aria-label={t("platform.filters.removeTag", { tag: labelOf(tag) })}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-700 hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-900/50 dark:text-primary-300"
            >
              <span className="truncate">{labelOf(tag)}</span>
              <X size={12} className="shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Where the folded panel opens up: from 640 px (Browse) or from 1024 px
 *  (Best AI for your work). Written out in full so that Tailwind builds every class. */
const FOLD = {
  sm: { button: "sm:hidden", panel: "hidden sm:block", openPanel: "mt-3 sm:mt-0", wrap: "mb-3 sm:mb-0", done: "sm:hidden",
    clear: "max-sm:[&_:is(input,select,button)]:scroll-mb-20" },
  lg: { button: "lg:hidden", panel: "hidden lg:block", openPanel: "mt-3 lg:mt-0", wrap: "mb-3 lg:mb-0", done: "lg:hidden",
    clear: "max-lg:[&_:is(input,select,button)]:scroll-mb-20" },
} as const;

/** One set of controls for both layouts. Collapsing keeps live filter state. */
export function ResultsFilters({
  children, scope, task, query, method, breakpoint = "sm", title, summary, done: doneLabel,
}: {
  children: ReactNode;
  scope: ScopeSelection;
  task?: string;
  query?: string;
  method?: string;
  /** From this screen width the controls always show and the button hides. */
  breakpoint?: keyof typeof FOLD;
  /** The button's title; "Filters" or "Search & filters" by default. */
  title?: string;
  /** What is applied, in the page's own words. Shown on its own line. */
  summary?: string[];
  /** The closing button's words, such as how many results there are. */
  done?: string;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const fold = FOLD[breakpoint];
  const active = summary ?? [
    query && t("platform.filters.quoted", { query }), task, method,
    scope.input_language && platformLanguageName(scope.input_language),
    scope.output_language && (scope.output_language === "same" ? t("platform.languages.sameAsInput") : platformLanguageName(scope.output_language)),
    ...scope.tags.map((tag) => tagLabel(tag)),
  ].filter(Boolean);
  function done() {
    setOpen(false);
    trigger.current?.focus();
  }
  return (
    <div className={fold.wrap}>
      <button type="button" ref={trigger} aria-expanded={open} aria-controls={id}
        onClick={() => setOpen(!open)}
        className={`flex min-h-11 w-full items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-left text-sm dark:border-neutral-700 dark:bg-neutral-900 ${fold.button}`}>
        <SlidersHorizontal size={16} aria-hidden="true" className="shrink-0" />
        {summary ? (
          // A long title leaves no room on one line: the summary wraps under it.
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{title ?? t("platform.filters.filters")}</span>
            {active.length > 0 && <><span className="sr-only">, </span><span className="block text-primary-700 dark:text-primary-300">{active.join(" · ")}</span></>}
          </span>
        ) : (
          <>
            <span className="shrink-0 font-medium">{title ?? (query === undefined ? t("platform.filters.filters") : t("platform.filters.searchAndFilters"))}</span>
            <span className="ml-auto min-w-0 truncate text-primary-700 dark:text-primary-300">
              {active.join(" · ")}
            </span>
          </>
        )}
        <ChevronDown size={16} aria-hidden="true" className={`shrink-0 ${open ? "rotate-180" : ""}`} />
      </button>
      {/* A control that gets focus scrolls clear of the sticky button. */}
      <div id={id} className={`${open ? fold.openPanel : fold.panel} ${fold.clear}`}>
        {children}
        {/* Stays in sight while the open panel is longer than the screen. */}
        <div className={`sticky bottom-3 z-10 mt-3 ${fold.done}`}>
          <button type="button" className={`${s.primaryButton} w-full shadow-lg`} onClick={done}>{doneLabel ?? t("platform.filters.showResults")}</button>
        </div>
      </div>
    </div>
  );
}

export function ScopeFilters({
  value,
  options,
  onChange,
  leadingFilter,
}: {
  value: ScopeSelection;
  options?: PlatformOptions;
  onChange: (scope: ScopeSelection) => void;
  leadingFilter?: ReactNode;
}) {
  const { t } = useTranslation();
  const id = useId();
  const languages = languageChoices(options?.languages, [
    value.input_language,
    value.output_language,
  ]);
  return (
    <section
      className={`${s.card} mb-4 p-3 sm:p-4`}
      aria-label={t("platform.filters.scopeLabel")}
    >
      <div className={`grid items-start gap-3 sm:gap-4 ${leadingFilter ? "min-[430px]:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
        {leadingFilter}
        <div>
          <label htmlFor={`${id}-input`} className={s.label}>
            {t("platform.languages.input")}
          </label>
          <select
            id={`${id}-input`}
            className={s.input}
            value={value.input_language}
            onChange={(event) =>
              onChange({
                ...value,
                input_language: event.target.value,
                output_language:
                  !event.target.value && value.output_language === "same"
                    ? ""
                    : value.output_language,
              })
            }
          >
            <option value="">{t("platform.languages.all")}</option>
            {languages.map(({ code, label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-output`} className={s.label}>
            {t("platform.languages.output")}
          </label>
          <select
            id={`${id}-output`}
            className={s.input}
            value={value.output_language}
            onChange={(event) =>
              onChange({ ...value, output_language: event.target.value })
            }
          >
            <option value="">{t("platform.languages.all")}</option>
            <option value="same" disabled={!value.input_language}>
              {t("platform.languages.sameAsInput")}
            </option>
            {languages.map(({ code, label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <ContextTagPicker
          value={value.tags}
          options={options?.tags ?? []}
          onChange={(tags) => onChange({ ...value, tags })}
        />
      </div>
    </section>
  );
}
