import { useDeferredValue, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { usePlatformEvaluationPage, usePlatformOptions } from "../hooks/usePlatform";
import { useRankedTasks } from "../hooks/useCommunity";
import { ContextTagPicker, PlatformPage, QueryState } from "../components/platform/PlatformUI";
import { MainRanking, RankingCard } from "../components/platform/RankingCards";
import { QueryErrorBoundary } from "../components/QueryErrorBoundary";
import { NextStep, StepCount, StepLine } from "../components/Steps";
import { platformStyles as s } from "../components/platform/platformStyles";
import {
  closeEvaluationCard,
  languageChoices,
  methodFrom,
  methodLabel,
  platformLanguageName,
  rememberLanguages,
  scopeFromParams,
  taskLabel,
} from "../components/platform/platformUtils";
import { PRESETS, isPresetTask, presetOf } from "../components/platform/presets";
import { byLanguage, byTask, mainTest, rememberChoice, rememberedChoice, siteLanguage, type LanguageChoice } from "../components/platform/rankings";
import type { Evaluation, EvaluationFilters } from "../types/platform";

/** The server's longest list. Every test in it is on the page. */
const MOST_TESTS = 100;
/** Small rankings shown at first in each part of the page. */
const CARDS_AT_FIRST = 12;

/** The kinds of transcription; "Both" is the default. */
const TRANSCRIPTION_KINDS = [
  { tasks: ["ocr", "transcription"], label: "site.find.both" },
  { tasks: ["ocr"], label: "site.find.scanned" },
  { tasks: ["transcription"], label: "site.find.recorded" },
];

const sameTasks = (a: string[], b: string[]) => a.length === b.length && a.every((task) => b.includes(task));

/** The addresses' names for the languages; the short ones are from old links. */
const LANGUAGE_PARAMS = ["input_language", "output_language", "from", "to"];

const TAB = "flex min-h-12 shrink-0 items-center whitespace-nowrap border-b-2 border-transparent px-3 text-sm font-medium text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white";
const TAB_ON = "aria-[current=true]:border-primary-600 aria-[current=true]:text-primary-800 dark:aria-[current=true]:border-primary-400 dark:aria-[current=true]:text-primary-200";

const NOTE_POINTS = [1, 2, 3, 4, 5, 6].map((n) => `site.find.note.p${n}`);

/** The most important point, and a button for the others. */
function ReadingNote() {
  const { t } = useTranslation();
  const [whole, setWhole] = useState(false);
  return (
    <aside aria-label={t("site.find.note.title")} className="mt-5 text-sm leading-6">
      <p className="text-neutral-700 dark:text-neutral-300">
        {!whole && <>{t("site.find.note.p2")}{" "}</>}
        <button type="button" aria-expanded={whole} aria-controls="reading-note-text" onClick={() => setWhole(!whole)}
          className="relative inline-flex items-center gap-0.5 font-medium text-primary-700 underline-offset-2 after:absolute after:-inset-y-2.5 after:inset-x-0 hover:underline dark:text-primary-300">
          {t("site.find.note.title")}
          <ChevronDown size={16} aria-hidden="true" className={whole ? "rotate-180" : ""} />
        </button>
      </p>
      <div id="reading-note-text" className={whole ? "" : "hidden"}>
        <ul className="list-disc space-y-1 pl-5 text-neutral-700 dark:text-neutral-300">
          {NOTE_POINTS.map((key) => <li key={key}>{t(key)}</li>)}
        </ul>
        <Link to="/about#read-a-ranking" className="mt-1 inline-flex min-h-11 items-center font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300">
          {t("site.find.note.howToRead")}
        </Link>
      </div>
    </aside>
  );
}

function EmptyBox({ title, children, actions }: { title: string; children?: ReactNode; actions: ReactNode }) {
  return (
    <section className={`${s.card} p-6`}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
      <div className="mt-4 flex flex-wrap gap-2">{actions}</div>
    </section>
  );
}

/** Tests side by side as small rankings; with ``lead``, one of them large and first. */
function Rankings({ evaluations, lead }: { evaluations: Evaluation[]; lead?: Evaluation }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const small = evaluations.filter((evaluation) => evaluation !== lead);
  const shown = all ? small : small.slice(0, CARDS_AT_FIRST);
  return (
    <div className="space-y-4">
      {lead && <QueryErrorBoundary key={lead.id}><MainRanking evaluation={lead} /></QueryErrorBoundary>}
      {shown.length > 0 && (
        <div className="sharp-grid sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((evaluation) => (
            <QueryErrorBoundary key={evaluation.id}><RankingCard evaluation={evaluation} /></QueryErrorBoundary>
          ))}
        </div>
      )}
      {shown.length < small.length && (
        <button type="button" className={s.secondaryButton} onClick={() => setAll(true)}>
          {t("site.find.showMore", { count: small.length - shown.length })}
        </button>
      )}
    </div>
  );
}

export default function FindAI() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tasks = params.getAll("task").filter(Boolean);
  const preset = presetOf(tasks);
  const otherTask = !preset && tasks.length ? tasks[0] : "";
  const translation = preset?.id === "translation";
  const [notHere, setNotHere] = useState(false);

  // The language of the results: what the address says, else what the person
  // chose here before, else the language of the site. It never hides a test:
  // the others stand under those that match.
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const scope = scopeFromParams(params);
  const languageKey = preset?.id === "transcription" ? "input_language" : "output_language";
  const inAddress = (key: string) => params.has(key) || params.has(key === "input_language" ? "from" : "to");
  const resolved = { ...scope, output_language: scope.output_language === "same" ? scope.input_language : scope.output_language };
  const remembered = rememberedChoice(locale);
  const choice: LanguageChoice = {
    language: inAddress(languageKey) ? resolved[languageKey] : remembered?.language ?? siteLanguage(locale),
    from: !translation ? "" : inAddress("input_language") ? resolved.input_language : remembered?.from ?? "",
  };

  // Everything else filters the list. The three main tasks need no filter for the material.
  const material = preset ? "" : scope.input_language;
  const query = params.get("q") ?? "";
  const deferredQuery = useDeferredValue(query);
  const method = params.get("method");
  const filters: Omit<EvaluationFilters, "limit" | "offset"> = {
    input_language: material || undefined,
    tags: scope.tags,
    task: tasks.length ? tasks : undefined,
    q: deferredQuery || undefined,
    method: method ? methodFrom(method) : undefined,
  };
  const filtersOn = scope.tags.length + (method ? 1 : 0) + (query ? 1 : 0) + (material ? 1 : 0);
  const [filtersOpen, setFiltersOpen] = useState(filtersOn > 0);
  const filtersId = useId();

  const options = usePlatformOptions();
  const ranked = useRankedTasks();
  const list = usePlatformEvaluationPage(filters, 1, MOST_TESTS, "discovery");
  const items = byTask(list.data?.items ?? []);
  const total = list.data?.total ?? 0;
  const empty = list.isSuccess && items.length === 0;
  // Why the list is empty: tests still collecting results (b), results for
  // the task with other filters (a), or no test at all (c).
  const collecting = usePlatformEvaluationPage({ ...filters, unranked_only: true }, 1, MOST_TESTS, "evaluations", empty);
  const taskOnly = usePlatformEvaluationPage({ task: filters.task }, 1, 1, "discovery", empty);
  const stillCollecting = empty ? (collecting.data?.items ?? []).filter((evaluation) => evaluation.status === "published") : [];

  const { matching, others } = byLanguage(items, choice);
  // One large ranking leads a task; Overview shows them all in one size.
  const lead = tasks.length ? mainTest(matching.length ? matching : others) : undefined;

  const languages = languageChoices(options.data?.languages, [choice.language, choice.from, material]);
  const moreTasks = (ranked.data?.items ?? [])
    .filter((item) => !isPresetTask(item.task))
    .map((item) => ({ id: item.task, label: taskLabel(item.task) }));
  if (otherTask && !moreTasks.some((item) => item.id === otherTask)) moreTasks.push({ id: otherTask, label: taskLabel(otherTask) });
  const selection = preset ? t(preset.label) : otherTask ? taskLabel(otherTask) : t("site.find.allTasks");

  // The words for the chosen languages, whole sentences in every language.
  const names = { language: platformLanguageName(choice.language), from: platformLanguageName(choice.from) };
  const pair = choice.from && choice.language ? "pair" : choice.from ? "from" : !choice.language ? "all" : translation ? "into" : "in";

  function update(change: (next: URLSearchParams) => void) {
    // A new choice leaves "My task is not here" for the results.
    setNotHere(false);
    setParams((current) => {
      const next = new URLSearchParams(current);
      change(next);
      next.delete("page");
      next.delete("prefer");
      closeEvaluationCard(next);
      return next;
    }, { replace: true });
  }
  const setParam = (key: string, value: string) => update((next) => (value ? next.set(key, value) : next.delete(key)));

  function setLanguages(next: LanguageChoice) {
    rememberChoice(locale, next);
    // The two languages of a translation also filter the list on Test AIs.
    if (translation) rememberLanguages({ input_language: next.from, output_language: next.language });
    update((address) => {
      LANGUAGE_PARAMS.forEach((key) => { if (translation || key !== "input_language" || languageKey === key) address.delete(key); });
      address.set(languageKey, next.language);
      if (translation) address.set("input_language", next.from);
    });
  }

  /** The address of a tab: the same languages and filters, for another task. */
  function tabParams(taskIds: string[]) {
    const next = new URLSearchParams(params);
    ["task", "page", "prefer", ...LANGUAGE_PARAMS].forEach((key) => next.delete(key));
    closeEvaluationCard(next);
    taskIds.forEach((task) => next.append("task", task));
    if (inAddress(languageKey)) next.set(presetOf(taskIds)?.id === "transcription" ? "input_language" : "output_language", choice.language);
    return next;
  }
  // The tab in use is in sight when the row is wider than the screen.
  const tabRow = useRef<HTMLDivElement>(null);
  const tabInUse = notHere ? "" : tasks.join();
  useEffect(() => {
    const row = tabRow.current;
    const tab = row?.querySelector<HTMLElement>("[aria-current=true]");
    if (row && tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
  }, [tabInUse]);

  const clearFilters = () => update((next) => {
    ["tag", "tags", "q", "method"].forEach((key) => next.delete(key));
    if (!preset) { next.delete("input_language"); next.delete("from"); }
  });

  const gradeOpen = stillCollecting.some((evaluation) => evaluation.methods.includes("human") && evaluation.participant_access === "public");
  // Grade answers and All tests filter by one task.
  const taskQuery = new URLSearchParams(tasks.slice(0, 1).map((task) => ["task", task]));
  const whatWorksLink = `/what-works${tasks.length === 1 ? `?task=${encodeURIComponent(tasks[0])}` : preset ? `?task=${encodeURIComponent(preset.tasks[0])}` : ""}`;
  // A new test starts with the task and languages chosen here.
  const input = preset?.id === "transcription" ? choice.language : translation ? choice.from : material;
  const createLink = `/studio?${new URLSearchParams([
    ["action", "create"],
    ...(tasks.length === 1 ? [["task", tasks[0]]] : []),
    ...(input ? [["input_language", input]] : []),
    ...(choice.language ? [["output_language", choice.language]] : []),
  ])}`;
  const waysForward = (
    <>
      <Link to="/evaluations/help" className={s.primaryButton}>{t("site.tabs.help")}</Link>
      <Link to={createLink} className={s.secondaryButton}>{t("site.common.createEvaluation")}</Link>
      <Link to={whatWorksLink} className={s.secondaryButton}>{t("site.find.seeWhatWorks")}</Link>
    </>
  );

  let emptyState: ReactNode = null;
  // The box in place of the results says what to do; a second one at the end would compete with it.
  let boxLeadsOn = notHere;
  if (notHere) {
    emptyState = <EmptyBox title={t("site.find.notHereTitle")} actions={waysForward}><p className={`${s.muted} mt-2`}>{t("site.find.notHereText")}</p></EmptyBox>;
  } else if (empty && !collecting.isLoading && !taskOnly.isLoading) {
    if (stillCollecting.length > 0) {
      const people = gradeOpen && preset?.id !== "transcription";
      emptyState = (
        <EmptyBox title={t("site.find.collecting", { count: stillCollecting.length, selection })}
          actions={<>
            {people
              ? <Link to={`/evaluate?${taskQuery}`} className={s.primaryButton}>{t("site.find.gradeThese")}</Link>
              : <Link to={`/evaluations?${taskQuery}`} className={s.primaryButton}>{t("site.find.exploreThese")}</Link>}
            <Link to={whatWorksLink} className={s.secondaryButton}>{t("site.find.seeWhatWorks")}</Link>
          </>} />
      );
    } else if (filtersOn > 0 && (taskOnly.data?.total ?? 0) > 0) {
      emptyState = (
        <EmptyBox title={t("site.find.noFilterMatch", { selection })}
          actions={<button type="button" className={s.primaryButton} onClick={clearFilters}>{t("site.find.clearFilters")}</button>} />
      );
    } else {
      boxLeadsOn = true;
      emptyState = <EmptyBox title={t("site.find.noEvaluation", { selection })} actions={waysForward}><p className={`${s.muted} mt-2`}>{t("site.find.notHereText")}</p></EmptyBox>;
    }
  }

  const languageField = (id: string, label: string, value: string, change: (value: string) => void) => (
    <div className="min-w-0 max-w-64 flex-1 basis-24">
      <label htmlFor={id} className={s.label}>{t(label)}</label>
      <select id={id} className={`${s.input} max-sm:!px-2`} value={value} onChange={(event) => change(event.target.value)}>
        <option value="">{t("platform.languages.all")}</option>
        {languages.map((language) => <option key={language.code} value={language.code}>{language.label}</option>)}
      </select>
    </div>
  );

  return (
    <PlatformPage>
      <StepLine current={3} className="mb-2 max-sm:hidden" />
      <header className="mb-1 pb-3 sm:mb-3 sm:pb-6">
        <StepCount current={3} />
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t("site.find.title")}</h1>
        <p className="mt-2 hidden max-w-2xl text-base leading-7 text-neutral-600 sm:block dark:text-neutral-400">{t("site.find.subtitle")}</p>
      </header>

      {/* Edge to edge on phones, so a cut-off name shows that the row goes on. */}
      <nav aria-label={t("site.find.need")} className="mb-4 max-sm:-mx-4">
        <div ref={tabRow} className="relative flex overflow-x-auto border-b border-neutral-300 [scrollbar-width:none] max-sm:px-1 dark:border-neutral-600 [&::-webkit-scrollbar]:hidden">
          {[{ id: "overview", tasks: [] as string[], label: "site.find.overview" }, ...PRESETS].map((tab) => (
            <Link key={tab.id} to={{ pathname: "/find", search: String(tabParams(tab.tasks)) }} onClick={() => setNotHere(false)}
              aria-current={!notHere && (tab.tasks.length ? preset?.id === tab.id : !tasks.length)} className={`${TAB} ${TAB_ON}`}>
              {t(tab.label)}
            </Link>
          ))}
          <select aria-label={t("site.find.moreTasks")} aria-current={notHere || Boolean(otherTask)}
            className={`${TAB} ${TAB_ON} max-w-56 cursor-pointer bg-transparent pr-2 dark:[&>option]:bg-neutral-900`}
            value={notHere ? "__not_here" : otherTask}
            onChange={(event) => {
              const value = event.target.value;
              const other = value === "__not_here";
              setNotHere(other);
              setParams(tabParams(value && !other ? [value] : []));
            }}>
            <option value="">{t("site.find.moreTasks")}</option>
            {moreTasks.map((task) => <option key={task.id} value={task.id}>{task.label}</option>)}
            <option value="__not_here">{t("site.find.notHere")}</option>
          </select>
        </div>
      </nav>

      {!notHere && (
        <section aria-label={t("site.find.filtersLabel")} className="mb-5">
          <div className="flex items-end gap-2 sm:gap-3">
            {translation && languageField("find-from", "site.find.from", choice.from, (from) => setLanguages({ ...choice, from }))}
            {languageField("find-language", translation ? "site.find.to" : "site.find.language", choice.language, (language) => setLanguages({ ...choice, language }))}
            <button type="button" aria-expanded={filtersOpen} aria-controls={filtersId} onClick={() => setFiltersOpen(!filtersOpen)}
              className={`${s.secondaryButton} shrink-0 ${translation ? "max-sm:!px-3" : ""}`}>
              <SlidersHorizontal size={16} aria-hidden="true" />
              {/* Beside two language fields, a phone has room for the sign only. */}
              <span className={translation ? "max-sm:sr-only" : ""}>{t("platform.find.moreFilters")}</span>
              {filtersOn > 0 && (
                <span className="rounded-full bg-primary-600 px-1.5 text-xs font-semibold text-white dark:bg-primary-400 dark:text-neutral-950">
                  <span aria-hidden="true">{filtersOn}</span>
                  <span className="sr-only">{t("platform.find.filtersOn", { count: filtersOn })}</span>
                </span>
              )}
            </button>
          </div>
          {preset?.id === "transcription" && (
            <div role="group" aria-label={t("site.find.transcriptionKind")} className="mt-3 flex flex-wrap gap-2">
              {TRANSCRIPTION_KINDS.map((option) => (
                <button key={option.label} type="button" aria-pressed={sameTasks(option.tasks, tasks)}
                  onClick={() => update((next) => { next.delete("task"); option.tasks.forEach((task) => next.append("task", task)); })}
                  className="min-h-11 rounded-md border border-neutral-300 px-3 text-sm text-neutral-700 aria-pressed:border-primary-600 aria-pressed:bg-primary-50 aria-pressed:font-medium aria-pressed:text-primary-800 dark:border-neutral-600 dark:text-neutral-200 dark:aria-pressed:border-primary-400 dark:aria-pressed:bg-primary-950/40 dark:aria-pressed:text-primary-200">
                  {t(option.label)}
                </button>
              ))}
            </div>
          )}
          <div id={filtersId} hidden={!filtersOpen} className={`${s.card} mt-3 p-4`}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="find-search" className={s.label}>{t("site.find.search")}</label>
                <div className="relative">
                  <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                  <input id="find-search" type="search" className={`${s.input} !pl-9`} value={query} onChange={(event) => setParam("q", event.target.value)} />
                </div>
              </div>
              <div>
                <label htmlFor="find-method" className={s.label}>{t("platform.methods.tabsLabel")}</label>
                <select id="find-method" className={s.input} value={method ?? ""} onChange={(event) => setParam("method", event.target.value)}>
                  <option value="">{t("platform.methods.allMethods")}</option>
                  <option value="human">{methodLabel("human")}</option>
                  <option value="ai">{methodLabel("ai")}</option>
                  <option value="script">{methodLabel("script")}</option>
                </select>
              </div>
              {!preset && (
                <div>
                  <label htmlFor="find-material" className={s.label}>{t("site.find.languageMaterial")}</label>
                  <select id="find-material" className={s.input} value={material}
                    onChange={(event) => update((next) => { next.delete("from"); if (event.target.value) next.set("input_language", event.target.value); else next.delete("input_language"); })}>
                    <option value="">{t("platform.languages.all")}</option>
                    {languages.map((language) => <option key={language.code} value={language.code}>{language.label}</option>)}
                  </select>
                </div>
              )}
              <ContextTagPicker value={scope.tags} options={options.data?.tags ?? []}
                onChange={(tags) => update((next) => { next.delete("tag"); next.delete("tags"); tags.forEach((tag) => next.append("tag", tag)); })} />
            </div>
            {filtersOn > 0 && <button type="button" className={`${s.textButton} mt-3 !px-0`} onClick={clearFilters}>{t("platform.filters.clear")}</button>}
          </div>
        </section>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {list.isPending || list.isFetching ? t("platform.state.updating") : t("site.find.count", { count: total })}
      </p>
      {notHere ? emptyState : (
        <QueryState loading={list.isPending} error={list.error} onRetry={() => { void list.refetch(); void options.refetch(); }}>
          {items.length ? (
            <div className={`transition-opacity ${matching.length ? "space-y-6" : "space-y-4"} ${list.isPlaceholderData ? "opacity-50" : ""}`}>
              {matching.length > 0 ? (
                <section aria-labelledby="find-matching">
                  <h2 id="find-matching" className="mb-3 text-lg font-semibold">{t(`site.find.results.${pair}`, names)}</h2>
                  <Rankings evaluations={matching} lead={lead} />
                </section>
              ) : (
                <p className="border-l-4 border-saffron-500 bg-saffron-50 px-3 py-2 text-sm leading-6 dark:bg-saffron-950/30">
                  <strong className="font-semibold">{t(`site.find.none.${pair}`, names)}</strong>{" "}
                  {t("site.find.closest")}{" "}
                  <Link to={createLink} className="font-medium text-primary-700 underline underline-offset-2 dark:text-primary-300">{t("site.common.createEvaluation")}</Link>
                </p>
              )}
              {others.length > 0 && (
                <section aria-labelledby="find-others">
                  {/* With nothing above it, the line above says the same. */}
                  <h2 id="find-others" className={matching.length ? "mb-3 text-lg font-semibold" : "sr-only"}>{t("site.find.otherLanguages")}</h2>
                  <Rankings evaluations={others} lead={matching.length ? undefined : lead} />
                </section>
              )}
              {total > items.length && <Link to={`/evaluations?${taskQuery}`} className={s.secondaryButton}>{t("site.tabs.browse")}</Link>}
            </div>
          ) : emptyState ?? <QueryState loading>{null}</QueryState>}
        </QueryState>
      )}
      {items.length > 0 && !notHere && <ReadingNote />}

      {boxLeadsOn ? <StepLine current={3} className="mt-8 sm:hidden" /> : <NextStep current={3} title={t("site.steps.notHere")} text={t("site.steps.notHereText")}>
        <Link to="/tests#create" className={s.primaryButton}>{t("site.steps.createPaper")}</Link>
        <Link to="/evaluations" className={s.secondaryButton}>{t("site.steps.helpTest")}</Link>
        <Link to="/evaluations/help" className={s.secondaryButton}>{t("site.tabs.help")}</Link>
      </NextStep>}

      <nav aria-label={t("site.find.endLinks")} className="mt-4 grid gap-3 sm:grid-cols-2">
        <Link to="/report" className={s.secondaryButton}>{t("site.find.foundMistake")}</Link>
        <Link to="/what-works" className={s.secondaryButton}>{t("site.find.learnOthers")}</Link>
      </nav>
    </PlatformPage>
  );
}
