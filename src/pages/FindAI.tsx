import { useDeferredValue, useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import { BookOpen, ChevronDown, Languages, LayoutGrid, ScanText, Search, SlidersHorizontal, type LucideIcon } from "lucide-react";
import { usePlatformEvaluationPage, usePlatformOptions } from "../hooks/usePlatform";
import { useRankedTasks } from "../hooks/useCommunity";
import { ContextTagPicker, PlatformPage, QueryState } from "../components/platform/PlatformUI";
import { MainRanking, RankingCard } from "../components/platform/RankingCards";
import { LanguagePicker } from "../components/platform/LanguagePicker";
import { OverviewPanel } from "../components/platform/OverviewPanel";
import { QueryErrorBoundary } from "../components/QueryErrorBoundary";
import { NextStep } from "../components/Steps";
import { platformStyles as s } from "../components/platform/platformStyles";
import {
  closeEvaluationCard,
  discoveryScopeFromParams,
  languageChoices,
  methodFrom,
  methodLabel,
  platformLanguageName,
  rememberLanguages,
  scopeFromParams,
  taskLabel,
} from "../components/platform/platformUtils";
import { OtherLanguages } from "../components/platform/OtherLanguages";
import { PRESETS, isPresetTask, presetOf } from "../components/platform/presets";
import { byLanguage, byTask, forgetChoice, rememberChoice, rememberedChoice, resultLanguage, siteLanguage, isTranscription, transcriptionKind, type LanguageChoice } from "../components/platform/rankings";
import { KINDS, gradedWithoutAnswers, isOfKind, languagesInAddress, testsOfOneRanking, type Kind } from "../components/platform/taskRanking";
import { useTaskRankings } from "../hooks/useTaskRankings";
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

const TAB = "flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white";
const TAB_ON = "aria-[current=true]:bg-primary-100 aria-[current=true]:text-primary-800 dark:aria-[current=true]:bg-primary-950 dark:aria-[current=true]:text-primary-200";
const OVERVIEW = { id: "overview", tasks: [] as string[], label: "site.find.overview" };
const TAB_ICONS: Record<string, LucideIcon> = { overview: LayoutGrid, knowledge: BookOpen, translation: Languages, transcription: ScanText };

const INLINE_LINK = "font-medium text-primary-700 underline underline-offset-2 dark:text-primary-300";

const NOTE_POINTS = [1, 2, 4, 7, 8, 3, 5, 9, 6].map((n) => `site.find.note.p${n}`);

/** The most important point here, and a button for all of them. */
function ReadingNote({ point }: { point: string }) {
  const { t } = useTranslation();
  const [whole, setWhole] = useState(false);
  return (
    <aside aria-label={t("site.find.note.title")} className="mt-5 text-sm leading-6">
      <p className="text-neutral-700 dark:text-neutral-300">
        {!whole && <>{t(point)}{" "}</>}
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

/** Where people share how they use AI for a task. */
const whatWorksLink = (task?: string) => `/what-works${task ? `?task=${encodeURIComponent(task)}` : ""}`;

/** Tests side by side as small rankings, after those that lead as large ones.
 *  In Overview, the leading ones stand in the panel above. */
function Rankings({ evaluations, leads, overview = false }: { evaluations: Evaluation[]; leads: Evaluation[][]; overview?: boolean }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  // The button goes away, so the keyboard goes on at the first new card.
  useEffect(() => { if (all) grid.current?.children[CARDS_AT_FIRST]?.querySelector("a")?.focus(); }, [all]);
  const large = useTaskRankings(leads.filter(([main]) => evaluations.includes(main)));
  // The tests of an average come first, each with its own results.
  const averages = large.filter(({ tests }) => tests.length > 1);
  const counted = averages.flatMap(({ tests }) => tests);
  // A test in another language than the ranking above is not in it for that reason alone.
  const partOf = (evaluation: Evaluation) => averages.some(({ tests, board }) => board && tests.includes(evaluation)) ? "counts"
    : large.some(({ tests }) => taskLabel(tests[0].task) === taskLabel(evaluation.task) && gradedWithoutAnswers([...tests, evaluation]).includes(evaluation)) ? "noAnswers" : undefined;
  const small = [...counted, ...evaluations.filter((evaluation) => !large.some(({ tests }) => tests.includes(evaluation)))];
  const shown = all ? small : small.slice(0, CARDS_AT_FIRST);
  return (
    <div className="space-y-4">
      {!overview && large.map((ranking) => (
        <QueryErrorBoundary key={ranking.tests[0].id}>
          <MainRanking ranking={ranking} titled={large.length === 1 && !isTranscription(ranking.tests[0].task)} whatWorks={whatWorksLink(ranking.tests[0].task)} />
        </QueryErrorBoundary>
      ))}
      {shown.length > 0 && (
        <div ref={grid} className="sharp-grid sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((evaluation) => (
            <QueryErrorBoundary key={evaluation.id}><RankingCard evaluation={evaluation} part={partOf(evaluation)} /></QueryErrorBoundary>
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

/** An answer in the "same" language is in the language of the material. */
const resolveSame = (scope: ReturnType<typeof scopeFromParams>) =>
  ({ ...scope, output_language: scope.output_language === "same" ? scope.input_language : scope.output_language });

export default function FindAI() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigationType = useNavigationType();
  const tasks = params.getAll("task").filter(Boolean);
  const preset = presetOf(tasks);
  const otherTask = !preset && tasks.length ? tasks[0] : "";
  const translation = preset?.id === "translation";
  // "My task is not here" is in the address, so Back leaves it.
  const notHere = params.has("not_here");

  // The language of the results: what the address says, else what the person
  // chose here before, else the language of the site. It never hides a test:
  // the others stand under those that match.
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const scope = scopeFromParams(params);
  const transcription = preset?.id === "transcription";
  const languageKey = transcription ? "input_language" : "output_language";
  const otherKey = transcription ? "output_language" : "input_language";
  const inAddress = (key: "input_language" | "output_language") => params.has(key) || params.has(key === "input_language" ? "from" : "to");
  const resolved = resolveSame(scope);
  const remembered = rememberedChoice(locale);
  // An old link can hold the one language of Knowledge and Transcription under the other name.
  const addressKey = inAddress(languageKey) ? languageKey : preset && !translation && inAddress(otherKey) ? otherKey : undefined;
  const choice: LanguageChoice = {
    language: addressKey ? resolved[addressKey]
      : remembered[transcription ? "material" : "language"] ?? siteLanguage(locale),
    from: !translation ? "" : inAddress("input_language") ? resolved.input_language : remembered.from ?? "",
  };

  // Everything else filters the list. The three main tasks need no filter for the material.
  const material = preset ? "" : scope.input_language;
  const query = params.get("q") ?? "";
  const deferredQuery = useDeferredValue(query);
  // The field has its own text: the address can come later, and would undo
  // letters while a person types. Back, and links to this page, set it again.
  const [typed, setTyped] = useState(query);
  const [visit, setVisit] = useState(location.key);
  if (navigationType !== "REPLACE" && visit !== location.key) {
    setVisit(location.key);
    setTyped(query);
  }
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
  // Why the list is empty: tests still collecting results (b), tests of the
  // task that the filters hide (a), or no test at all (c).
  const collecting = usePlatformEvaluationPage({ ...filters, unranked_only: true }, 1, MOST_TESTS, "evaluations", empty);
  const taskOnly = usePlatformEvaluationPage({ task: filters.task }, 1, 1, "evaluations", empty);
  const unranked = empty ? (collecting.data?.items ?? []).filter((evaluation) => evaluation.status === "published") : [];
  // The server lists a test as unranked too when only its team may see the results, or when its run stopped.
  const stillCollecting = unranked.filter((evaluation) => evaluation.can_view_results && !["incomplete", "failed", "cancelled"].includes(evaluation.result_summary?.status ?? ""));
  const teamOnly = unranked.some((evaluation) => !evaluation.can_view_results);

  const { matching, others } = byLanguage(items, choice);
  // One large ranking leads a task, always in the chosen language. Pages and recordings need different AIs, so each has its own.
  // Overview has them side by side in one panel; other tasks are small there.
  const overview = !tasks.length && !notHere;
  const kinds = KINDS.filter((kind) => !preset || (kind.preset === preset.id && (preset.id !== "transcription" || tasks.includes(kind.id))));
  const leads = (otherTask ? [matching] : kinds.map((kind) => matching.filter((test) => isOfKind(kind, test))))
    .map(testsOfOneRanking)
    // "Other" is no kind of work: its tests have nothing in common.
    .map((tests) => (otherTask === "other" ? tests.slice(0, 1) : tests))
    .filter((tests) => tests.length);
  const allLoaded = list.isSuccess && total <= items.length;
  // A kind of work without results in the language links to those in other
  // languages (NT, 2026-12-22: numbers of another language are confusing there).
  const inKind = (kind: Pick<Kind, "tasks">) => (test: Evaluation) => Boolean(otherTask) || isOfKind(kind, test);
  const othersOf = (kind: Pick<Kind, "tasks">) => (matching.some(inKind(kind)) ? [] : others.filter(inKind(kind)));
  const missing = (otherTask ? [{ id: otherTask, label: "", tasks: [otherTask] }] : kinds).filter((kind) => othersOf(kind).length);
  const linked = missing.flatMap(othersOf);
  const listed = items.filter((test) => !linked.includes(test));
  const otherResults = others.filter((test) => !linked.includes(test));
  // In Overview, what the panel does not show; an average has its tests here.
  const rest = overview ? listed.filter((test) => !leads.some((lead) => lead.length === 1 && lead[0] === test)) : [];

  const languages = languageChoices(options.data?.languages, [choice.language, choice.from, material]);
  const moreTasks = (ranked.data?.items ?? [])
    .filter((item) => !isPresetTask(item.task))
    .map((item) => ({ id: item.task, label: taskLabel(item.task) }));
  if (otherTask && !moreTasks.some((item) => item.id === otherTask)) moreTasks.push({ id: otherTask, label: taskLabel(otherTask) });
  const selection = transcription && tasks.length === 1 ? t(transcriptionKind(tasks[0])) : preset ? t(preset.label) : otherTask ? taskLabel(otherTask) : t("site.find.allTasks");

  // The words for the chosen languages, whole sentences in every language.
  const names = { language: platformLanguageName(choice.language), from: platformLanguageName(choice.from) };
  const pair = choice.from && choice.language ? "pair" : choice.from ? "from" : !choice.language ? "all" : translation ? "into" : "in";
  // With a filter on, or in a longer list, there may be results in the language.
  const none = t(filtersOn ? "site.find.filteredNone" : allLoaded ? `site.find.none.${pair}` : "site.find.others", names);

  function update(change: (next: URLSearchParams) => void) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      // Old links use short names, and "same" for the language of the answer:
      // written out, so that a change of one language keeps the other.
      const languages = resolveSame(scopeFromParams(next));
      for (const [key, old] of [["input_language", "from"], ["output_language", "to"]] as const) {
        if (next.has(key) || next.has(old)) next.set(key, languages[key]);
        next.delete(old);
      }
      change(next);
      ["page", "prefer", "not_here"].forEach((key) => next.delete(key));
      closeEvaluationCard(next);
      return next;
    }, { replace: true });
  }
  const setParam = (key: string, value: string) => update((next) => (value ? next.set(key, value) : next.delete(key)));

  function setLanguages(change: Partial<LanguageChoice>) {
    rememberChoice(locale, transcription ? { material: change.language } : change);
    // A language chosen for a translation also filters the list on Test AIs; the one not chosen here stays as it was there.
    const { input_language, output_language } = discoveryScopeFromParams(new URLSearchParams());
    if (translation) rememberLanguages({ input_language: change.from ?? input_language, output_language: change.language ?? output_language });
    update((address) => {
      if (change.language !== undefined) address.set(languageKey, change.language);
      if (change.from !== undefined) address.set("input_language", change.from);
    });
  }

  /** The address of a tab: the same language of the answers and filters, for another task. */
  function tabParams(taskIds: string[]) {
    const next = new URLSearchParams(params);
    ["task", "page", "prefer", "not_here", ...LANGUAGE_PARAMS].forEach((key) => next.delete(key));
    closeEvaluationCard(next);
    taskIds.forEach((task) => next.append("task", task));
    // The three main tasks have no filter for the material.
    const target = presetOf(taskIds)?.id;
    if (material && (!target || target === "translation")) next.set("input_language", material);
    if (addressKey && transcription === (target === "transcription")) next.set(languageKey, choice.language);
    // The tab in use keeps both languages of the address.
    if (translation && target === "translation" && inAddress("input_language")) next.set("input_language", choice.from);
    return next;
  }
  /** From a link far down in Overview: the tab starts at its top, also for the keyboard. */
  function openTab(event: MouseEvent) {
    // The link opens somewhere else: this page stays as it is.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    tabRow.current?.scrollIntoView?.({ block: "start" });
    results.current?.focus({ preventScroll: true });
  }
  /** The tab of a kind of work, at the ranking that Overview shows of it. */
  function kindLink(kind: Pick<Kind, "tasks">, test?: Evaluation) {
    const next = tabParams(kind.tasks);
    if (test) languagesInAddress(test).forEach(([key, value]) => next.set(key, value));
    return { pathname: "/find", search: String(next) };
  }
  /** The tab of a kind of work, with the results in all languages. */
  function allLanguages(kind: Pick<Kind, "tasks">) {
    const next = tabParams(kind.tasks);
    LANGUAGE_PARAMS.forEach((key) => next.delete(key));
    const target = presetOf(kind.tasks)?.id;
    next.set(target === "transcription" ? "input_language" : "output_language", "");
    if (target === "translation") next.set("input_language", "");
    return { pathname: "/find", search: String(next) };
  }
  // The tab in use is in sight when the row is wider than the screen.
  const tabRow = useRef<HTMLDivElement>(null);
  const tabInUse = notHere ? "not_here" : tasks.join();
  useEffect(() => {
    const row = tabRow.current;
    const tab = row?.querySelector<HTMLElement>("[aria-current=true]");
    if (row && tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
  }, [tabInUse, locale]);

  const results = useRef<HTMLDivElement>(null);
  const clearFilters = () => {
    update((next) => ["tag", "tags", "q", "method", ...(preset ? [] : ["input_language"])].forEach((key) => next.delete(key)));
    setTyped("");
    // The button goes away, so the keyboard goes on at the results.
    results.current?.focus();
  };

  // A new language of the site starts the page at results in it again.
  const siteLocale = useRef(locale);
  useEffect(() => {
    if (siteLocale.current === locale) return;
    siteLocale.current = locale;
    forgetChoice();
    setParams((current) => {
      const next = new URLSearchParams(current);
      // In Overview and the other tasks, the language of the material is a filter: it stays.
      (preset ? LANGUAGE_PARAMS : ["output_language", "to"]).forEach((key) => next.delete(key));
      return next;
    }, { replace: true });
  }, [locale, setParams, preset]);

  const gradeOpen = stillCollecting.some((evaluation) => evaluation.methods.includes("human") && evaluation.participant_access === "public");
  // Grade answers and All tests filter by one task.
  const taskQuery = new URLSearchParams(tasks.slice(0, 1).map((task) => ["task", task]));
  const whatWorks = whatWorksLink(tasks.length === 1 ? tasks[0] : undefined);
  // These tests, whatever languages were chosen before; those pages take one task or all.
  const collectingTasks = new Set(stillCollecting.map((evaluation) => evaluation.task));
  const collectingQuery = `${collectingTasks.size === 1 ? `task=${encodeURIComponent([...collectingTasks][0])}&` : ""}input_language=&output_language=`;
  const waysForward = (
    <>
      <Link to="/evaluations/help" className={s.primaryButton}>{t("site.tabs.help")}</Link>
      <Link to="/evaluations/new" className={s.secondaryButton}>{t("site.common.createEvaluation")}</Link>
      <Link to={whatWorks} className={s.secondaryButton}>{t("site.find.seeWhatWorks")}</Link>
    </>
  );

  let emptyState: ReactNode = null;
  // The box in place of the results says what to do; a second one at the end would compete with it.
  let boxLeadsOn = notHere;
  if (notHere) {
    emptyState = <EmptyBox title={t("site.find.notHereTitle")} actions={waysForward}><p className={`${s.muted} mt-2`}>{t("site.find.notHereText")}</p></EmptyBox>;
  } else if (empty && collecting.isSuccess && taskOnly.isSuccess) {
    const clear = <button type="button" className={stillCollecting.length ? s.secondaryButton : s.primaryButton} onClick={clearFilters}>{t("site.find.clearFilters")}</button>;
    if (stillCollecting.length > 0) {
      const people = gradeOpen && !transcription;
      emptyState = (
        <EmptyBox title={t("site.find.collecting", { count: stillCollecting.length, selection })}
          actions={<>
            {people
              ? <Link to={`/evaluate?${collectingQuery}`} className={s.primaryButton}>{t("site.find.gradeThese")}</Link>
              : <Link to={`/evaluations?${collectingQuery}`} className={s.primaryButton}>{t("site.find.exploreThese")}</Link>}
            {filtersOn > 0 ? clear : <Link to={whatWorks} className={s.secondaryButton}>{t("site.find.seeWhatWorks")}</Link>}
          </>} />
      );
    } else if (filtersOn > 0 && taskOnly.data.total > 0) {
      emptyState = <EmptyBox title={t("site.find.noFilterMatch", { selection })} actions={clear} />;
    } else if (taskOnly.data.total > 0) {
      // Tests whose results only the team may see, that stopped, or that ended with too few votes.
      boxLeadsOn = true;
      emptyState = <EmptyBox title={t(teamOnly ? "site.find.teamOnly" : "site.find.noResult", { selection })} actions={waysForward} />;
    } else {
      boxLeadsOn = true;
      emptyState = <EmptyBox title={t("site.find.noEvaluation", { selection })} actions={waysForward}><p className={`${s.muted} mt-2`}>{t("site.find.notHereText")}</p></EmptyBox>;
    }
  }

  // Without any test of the task, a language or a filter changes nothing. Open filters stay: a person may be typing.
  const fields = !(empty && filtersOn === 0 && !filtersOpen && taskOnly.data?.total === 0);
  // How many tests stand in each language. Only when all of them are here.
  const known = allLoaded && !list.isPlaceholderData && !notHere;
  const countsFor = (key: keyof LanguageChoice) => {
    if (!known) return undefined;
    const stated = (test: Evaluation) => (key === "from" ? test.input_language : resultLanguage(test));
    return {
      tests: new Map(languages.map(({ code }) => [code, byLanguage(items, { ...choice, [key]: code }).matching.length])),
      unstated: byLanguage(items, { ...choice, [key]: "" }).matching.filter((test) => !stated(test)).length,
    };
  };
  const picker = (key: keyof LanguageChoice) => {
    const other = translation && Boolean(key === "from" ? choice.language : choice.from);
    return (
      <LanguagePicker key={key} id={key === "from" ? "find-from" : "find-language"} value={choice[key]} languages={languages}
        label={(language) => t(`site.find.heading.${!translation ? "change" : key === "from" ? "changeFrom" : "changeTo"}`, { language })}
        counts={countsFor(key)} narrowed={filtersOn > 0 || other} seeOthers={!overview && Boolean(choice[key]) && otherResults.some((test) => !(key === "from" ? test.input_language : resultLanguage(test)))}
        note={overview && known && items.some(({ task }) => task === "translation") ? t("site.find.picker.translation") : undefined}
        onChange={(code) => setLanguages({ [key]: code })} />
    );
  };
  const heading = overview ? "overview" : translation ? "translation" : transcription ? "transcription" : "topic";
  return (
    <PlatformPage>
      <header className="mb-1 pb-3">
        {/* On a phone the title stays on one line, so that the bars are on the first screen. */}
        <h1 className="font-display text-xl/8 font-extrabold min-[400px]:text-2xl/8 tracking-tight sm:text-4xl">{t("site.find.title")}</h1>
        <p className="mt-2 hidden max-w-2xl text-base leading-7 text-neutral-600 sm:block dark:text-neutral-400">{t("site.find.subtitle")} <Link to="/#how-it-works" className="whitespace-nowrap font-medium text-primary-700 underline underline-offset-2 dark:text-primary-300">{t("site.find.howWeTest")}</Link></p>
      </header>

      {/* Edge to edge on phones, so a cut-off name shows that the row goes on. */}
      <nav aria-label={t("site.find.need")} className="mb-4 max-sm:-mx-4">
        <div ref={tabRow} className="relative flex scroll-mt-20 gap-1 overflow-x-auto [scrollbar-width:none] max-sm:px-4 [&::-webkit-scrollbar]:hidden">
          {[OVERVIEW, ...PRESETS].map((tab) => {
            const Icon = TAB_ICONS[tab.id];
            return <Link key={tab.id} to={{ pathname: "/find", search: String(tabParams(tab.tasks)) }}
              aria-current={!notHere && (tab.tasks.length ? preset?.id === tab.id : !tasks.length)} className={`${TAB} ${TAB_ON}`}>
              <Icon size={16} aria-hidden="true" />
              {t(tab.label)}
            </Link>;
          })}
          <select aria-label={t("site.find.moreTasks")} aria-current={notHere || Boolean(otherTask)}
            className={`${TAB} ${TAB_ON} max-w-56 cursor-pointer bg-transparent pr-2 dark:[&>option]:bg-neutral-900`}
            value={notHere ? "__not_here" : otherTask}
            onChange={(event) => {
              const value = event.target.value;
              const other = value === "__not_here";
              const next = tabParams(value && !other ? [value] : []);
              if (other) next.set("not_here", "1");
              setParams(next);
            }}>
            <option value="">{t("site.find.moreTasks")}</option>
            {moreTasks.map((task) => <option key={task.id} value={task.id}>{task.label}</option>)}
            <option value="__not_here">{t("site.find.notHere")}</option>
          </select>
        </div>
      </nav>

      {!notHere && (fields || transcription) && (
        <section aria-label={t("site.find.filtersLabel")} className="mb-4 sm:mb-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="min-w-0 py-1.5 font-display text-xl/8 font-bold tracking-tight text-neutral-950 sm:text-2xl/8 [&:lang(bo)]:leading-10 dark:text-neutral-50">
              {fields ? <Trans i18nKey={`site.find.heading.${heading}`} values={{ topic: selection }} components={{ lang: picker("language"), from: picker("from") }} /> : selection}
            </h2>
            <button type="button" hidden={!fields} aria-expanded={filtersOpen} aria-controls={filtersId} onClick={() => setFiltersOpen(!filtersOpen)}
              className={`${s.secondaryButton} shrink-0 max-sm:!px-3`}>
              <SlidersHorizontal size={16} aria-hidden="true" />
              {/* Beside the title, a phone has room for the sign only. */}
              <span className="max-sm:sr-only">{t("site.find.filters")}</span>
              {filtersOn > 0 && (
                <span className="rounded-full bg-primary-600 px-1.5 text-xs font-semibold text-white dark:bg-primary-400 dark:text-neutral-950">
                  <span aria-hidden="true">{filtersOn}</span>
                  <span className="sr-only">{t("platform.find.filtersOn", { count: filtersOn })}</span>
                </span>
              )}
            </button>
          </div>
          {transcription && (
            <div role="group" aria-label={t("site.find.transcriptionKind")} className="mt-2 flex flex-wrap gap-2">
              {TRANSCRIPTION_KINDS.map((option) => (
                <button key={option.label} type="button" aria-pressed={sameTasks(option.tasks, tasks)}
                  onClick={() => update((next) => { next.delete("task"); option.tasks.forEach((task) => next.append("task", task)); })}
                  className="min-h-11 rounded-md border border-neutral-300 px-3 text-sm text-neutral-700 aria-pressed:border-primary-600 aria-pressed:bg-primary-50 aria-pressed:font-medium aria-pressed:text-primary-800 dark:border-neutral-600 dark:text-neutral-200 dark:aria-pressed:border-primary-400 dark:aria-pressed:bg-primary-950/40 dark:aria-pressed:text-primary-200">
                  {t(option.label)}
                </button>
              ))}
            </div>
          )}
          <div id={filtersId} hidden={!fields || !filtersOpen} className={`${s.card} mt-3 p-4`}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="find-search" className={s.label}>{t("site.find.search")}</label>
                <div className="relative">
                  <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                  <input id="find-search" type="search" className={`${s.input} !pl-9`} value={typed} onChange={(event) => { setTyped(event.target.value); setParam("q", event.target.value); }} />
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
                    onChange={(event) => setParam("input_language", event.target.value)}>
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
        {/* The first loading, an error and the box of "My task is not here" speak for themselves. */}
        {notHere || !list.isSuccess ? "" : list.isFetching ? t("platform.state.updating") : t("site.find.count", { count: total })}
      </p>
      <div ref={results} tabIndex={-1} className="outline-none">
      {notHere ? emptyState : (
        <QueryState loading={list.isPending} error={list.error ?? (empty ? collecting.error ?? taskOnly.error : null)}
          onRetry={() => { void list.refetch(); void options.refetch(); if (empty) { void collecting.refetch(); void taskOnly.refetch(); } }}>
          {items.length ? (
            <div className={`transition-opacity space-y-4 ${list.isPlaceholderData ? "opacity-50" : ""}`}>
              {!matching.length && filtersOn > 0 && <button type="button" className={INLINE_LINK} onClick={clearFilters}>{t("site.find.clearFilters")}</button>}
              {overview ? <>
                <OverviewPanel kinds={kinds} leads={leads} othersOf={othersOf} none={none} linkOf={(kind, test) => (test || !othersOf(kind).length ? kindLink(kind, test) : allLanguages(kind))}
                  empty={filtersOn > 0 ? "site.find.filteredHere" : allLoaded ? "site.find.columns.none" : ""}
                  onOpen={openTab} />
                {rest.length > 0 && (
                  <section aria-labelledby="find-rest" className="pt-3">
                    <h2 id="find-rest" className="mb-3 text-lg font-semibold">{t("site.find.otherResults")}</h2>
                    <Rankings overview evaluations={listed} leads={leads} />
                  </section>
                )}
              </> : <>
              {matching.length > 0 && (
                // The title above says the same.
                <section aria-label={t(`site.find.results.${pair}`, names)}>
                  <Rankings key={tasks.join()} evaluations={matching} leads={leads} />
                </section>
              )}
              {missing.map((kind) => (
                <section key={kind.id} aria-label={kind.label ? t(kind.label) : selection} className={`${s.card} p-4 sm:p-6`}>
                  {transcription && <h3 className="mb-1 font-display text-xl/7 font-bold [&:lang(bo)]:leading-9">{t(kind.label)}</h3>}
                  <OtherLanguages message={none} tests={othersOf(kind)} linkOf={(test) => (test ? kindLink(kind, test) : allLanguages(kind))} onOpen={openTab} />
                </section>
              ))}
              {otherResults.length > 0 && (
                <section aria-labelledby="find-others">
                  <h2 id="find-others" className="mb-3 text-lg font-semibold">{t("site.find.otherResults")}</h2>
                  <Rankings key={tasks.join()} evaluations={otherResults} leads={leads} />
                </section>
              )}
              </>}
              {total > items.length && <Link to={`/evaluations?${taskQuery}`} className={s.secondaryButton}>{t("site.tabs.browse")}</Link>}
            </div>
          ) : emptyState ?? <QueryState loading>{null}</QueryState>}
        </QueryState>
      )}
      </div>
      {leads.length + otherResults.length > 0 && !notHere && <ReadingNote point={`site.find.note.${items.length > 1 && !overview ? "p1" : "p2"}`} />}

      {!boxLeadsOn && <NextStep title={t("site.steps.notHere")} text={t("site.steps.notHereText")}>
        <Link to="/tests/new" className={s.primaryButton}>{t("site.steps.createPaper")}</Link>
        <Link to="/evaluations" className={s.secondaryButton}>{t("site.steps.helpTest")}</Link>
        <Link to="/evaluations/help" className={s.secondaryButton}>{t("site.tabs.help")}</Link>
      </NextStep>}

      <nav aria-label={t("site.find.endLinks")} className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {/* Only where a computer program grades can people submit answers. */}
        {items.some((evaluation) => evaluation.methods.includes("script")) && <Link to={`/evaluate?method=script${tasks.length === 1 ? `&${taskQuery}` : ""}`} className={s.secondaryButton}>{t("site.testAIs.script.button")}</Link>}
        <Link to="/report" className={s.secondaryButton}>{t("site.find.foundMistake")}</Link>
        {/* A larger screen has this link under the title. */}
        <Link to="/#how-it-works" className={`${s.secondaryButton} sm:!hidden`}>{t("site.find.howWeTest")}</Link>
        {/* A tab has this link in its large ranking or its empty box. */}
        {!tasks.length && !notHere && <Link to="/what-works" className={s.secondaryButton}>{t("site.find.learnOthers")}</Link>}
      </nav>
    </PlatformPage>
  );
}
