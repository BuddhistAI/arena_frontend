// Exam papers for AI at /tests: one line for each paper, grouped by what a
// person can do with it (design: docs/designs/2026-12-22-papers-and-tests.md, 2).
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Search } from "lucide-react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { SmartLink } from "../components/about/AboutUI";
import { KNOWLEDGE_BASE_TEST_SETS_URL } from "../components/about/aboutStyles";
import { ExamPaperRow, KnownSetRow, Rows, SitePaperRow, useLabels } from "../components/papers/PaperRows";
import { paperLanguages } from "../components/papers/kinds";
import { NextStep, StepCount, StepLine } from "../components/Steps";
import { formStyles as s } from "../components/studio/formUtils";
import { InfoTip } from "../components/ui/InfoTip";
import { ui } from "../components/ui/styles";
import { EXAM_PAPERS, LINEAGES, TEST_SETS } from "../data/testSets";
import { getFilesLink, sectionOf } from "../data/testSets/sections";
import { useIsAdmin } from "../hooks/useCommunity";
import { usePapers } from "../hooks/usePapers";

/** How many lines a group shows before "Show all". */
const FIRST = 5;
type Filter = "all" | "questions" | "key";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "papers.list.all" },
  { id: "questions", label: "papers.list.questionsOnly" },
  { id: "key", label: "papers.list.answerKey" },
];

/** Old links to a part of this page open it with the filter that shows that part. */
const OLD_PARTS: Record<string, Filter> = {
  "exam-papers": "questions", "expert-questions": "key", combined: "key", "with-answer-key": "key",
  "knowledge-questions": "key", "translation-tests": "key", "transcription-tests": "key", "other-tasks": "key",
};

/** Stages from the most used to the least used: the knowledge base's own `use` words. */
const STAGE_ORDER = ["leaderboard", "external-leaderboard", "imported", "pilot", "building", "not-started", "planned", "listed"];
const stageRank = (use: string) => STAGE_ORDER.indexOf(use) + 1 || STAGE_ORDER.length + 1;

const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();

/** A group of lines: the first ones, then all on request. A search shows every match. */
function Group({ id, title, text, extra, items, searching }: {
  id: string; title: string; text?: string; extra?: ReactNode; items: ReactNode[]; searching: boolean;
}) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  if (!items.length) return null;
  const shown = all || searching ? items : items.slice(0, FIRST);
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-6">
      <h2 id={`${id}-title`} className={ui.h2}>{title}</h2>
      {text && <p className="mt-1 text-sm leading-6">{text}</p>}
      {extra}
      <div className="mt-3"><Rows label={title}>{shown}</Rows></div>
      {!searching && items.length > FIRST && (
        <button type="button" aria-expanded={all} className={`${s.secondary} mt-3`} onClick={() => setAll(!all)}>
          {all ? t("papers.list.showFewer") : t("papers.list.showAll", { count: items.length })}
        </button>
      )}
    </section>
  );
}

export default function TestSets() {
  const { t } = useTranslation();
  const label = useLabels();
  const team = useIsAdmin();
  const papers = usePapers();
  const { hash } = useLocation();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const lineage = params.get("lineage") ?? "";
  const show = params.get("show");
  const part = OLD_PARTS[params.get("kind") ?? ""] ?? OLD_PARTS[hash.slice(1)];
  const filter: Filter = FILTERS.find((entry) => entry.id === show)?.id ?? part ?? (lineage ? "questions" : "all");

  // A link to one lineage's papers opens at them.
  useEffect(() => {
    if (lineage) document.getElementById("waiting")?.scrollIntoView?.({ block: "start" });
  }, [lineage]);

  const terms = fold(query).trim().split(/\s+/).filter(Boolean);
  const matches = (text: (string | number | null | undefined)[]) => {
    const haystack = fold(text.filter(Boolean).join(" "));
    return terms.every((term) => haystack.includes(term));
  };
  const allows = (withKey: boolean) => filter === "all" || (filter === "key") === withKey;

  // The box to create a paper was once at the end of this page.
  if (hash === "#create") return <Navigate to="/tests/new" replace />;

  const site = (papers.data ?? []).filter((paper) => allows(paper.has_key) &&
    matches([paper.name, paper.maker, paper.publisher, paper.license, paperLanguages(paper), t(`papers.kinds.${paper.kind}`)]));
  const sets = TEST_SETS
    .filter((set) => allows(sectionOf(set) !== "exam") && matches([set.name, set.detail, set.level, set.made_by, set.format, set.size, ...(set.languages ?? []),
      ...set.traditions, ...set.traditions.map(label.tradition), label.kind(set.kind), label.use(set.use), label.access(set.access)]))
    .sort((a, b) => stageRank(a.use) - stageRank(b.use));
  const exams = !allows(false) ? [] : EXAM_PAPERS.filter((paper) => (!lineage || terms.length > 0 || paper.lineage === lineage) &&
    matches([paper.id, paper.title, paper.subject, paper.institution, paper.institution_bo, paper.lineage, label.lineage(paper.lineage), paper.year_of_study, paper.exam_year]));
  const mine = site.filter((paper) => paper.owned);
  const shared = site.filter((paper) => !paper.owned);
  const ready = sets.filter((set) => getFilesLink(set));
  const known = sets.filter((set) => !getFilesLink(set));
  const found = site.length + sets.length + exams.length;

  const update = (changes: Record<string, string>) => setParams((current) => {
    const next = new URLSearchParams(current);
    next.delete("kind");
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return next;
  }, { replace: true });

  return (
    <div className="page-frame mx-auto w-full max-w-5xl px-4 pb-16 pt-3 text-neutral-900 sm:px-6 sm:pt-5 lg:px-8 lg:pt-8 dark:text-neutral-100">
      <StepLine current={1} className="max-sm:hidden" />
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <StepCount current={1} />
          <h1 className={ui.h1}>{t("site.tests.title")}</h1>
        </div>
        <SmartLink to="/tests/new" className={s.primary}><Plus size={17} aria-hidden="true" />{t("papers.list.create")}</SmartLink>
      </header>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-3.5 size-5 text-neutral-400" aria-hidden />
        <input type="search" value={query} onChange={(event) => update({ q: event.target.value })}
          placeholder={t("testSets.search.label")} aria-label={t("testSets.search.label")} className={`${s.input} pl-11`} />
      </div>
      <div role="group" aria-label={t("papers.list.filter")} className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
        {FILTERS.map(({ id, label: name }) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => update({ show: id, lineage: "" })}
            className="min-h-11 rounded-full border border-neutral-300 bg-white px-2.5 text-sm font-medium sm:px-4 hover:border-primary-400 aria-pressed:border-primary-600 aria-pressed:bg-primary-600 aria-pressed:text-white dark:border-neutral-600 dark:bg-neutral-900 dark:aria-pressed:border-primary-400 dark:aria-pressed:bg-primary-400 dark:aria-pressed:text-neutral-950">
            {t(name)}
          </button>
        ))}
        <InfoTip about={t("papers.list.answerKey")}>{t("papers.list.keyInfo")}</InfoTip>
      </div>
      <p className="sr-only" aria-live="polite">{terms.length > 0 && t("testSets.search.found", { count: found })}</p>

      <div className="mt-6 space-y-8">
        {papers.isError && (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
            <p>{t("papers.loadFailed")}</p>
            <button type="button" className={s.secondary} onClick={() => void papers.refetch()}>{t("papers.retry")}</button>
          </div>
        )}
        {found === 0 && !papers.isPending && (
          <div className="flex flex-wrap items-center gap-3">
            <p>{t("papers.list.empty")}</p>
            <button type="button" className={s.secondary} onClick={() => update({ q: "", show: "", lineage: "" })}>{t("papers.list.clear")}</button>
          </div>
        )}
        <Group id="your-papers" title={t("papers.list.yours")} searching={terms.length > 0}
          items={mine.map((paper) => <SitePaperRow key={paper.id} paper={paper} />)} />
        <Group id="ready" title={t("papers.list.ready")} searching={terms.length > 0}
          items={[...shared.map((paper) => <SitePaperRow key={paper.id} paper={paper} />), ...ready.map((set) => <KnownSetRow key={set.name} set={set} />)]} />
        <Group id="known" title={t("papers.list.known")} searching={terms.length > 0}
          items={known.map((set) => <KnownSetRow key={set.name} set={set} />)} />
        <Group key={lineage} id="waiting" title={t("papers.list.waiting")} text={t("papers.list.waitingText")} searching={terms.length > 0}
          extra={terms.length === 0 && (
            <select aria-label={t("testSets.papers.lineageLabel")} className={`${s.input} mt-2 sm:max-w-xs`} value={lineage}
              onChange={(event) => update({ lineage: event.target.value, show: filter })}>
              <option value="">{t("testSets.papers.all")}</option>
              {LINEAGES.map(({ lineage: id, count }) => <option key={id} value={id}>{label.lineage(id)} ({count})</option>)}
            </select>
          )}
          items={exams.map((paper) => <ExamPaperRow key={paper.id} paper={paper} team={team} />)} />

        <p className="flex flex-wrap items-center gap-x-5 text-sm">
          <SmartLink to="/partners#join" className={s.secondary}>{t("site.tests.sharePapers")}</SmartLink>
          <SmartLink to="/studio?action=contribute" className={s.quiet}>{t("studio.contribute.title")}</SmartLink>
          <span className="py-2 text-xs text-neutral-600 dark:text-neutral-400"><SmartLink to={KNOWLEDGE_BASE_TEST_SETS_URL}>{t("testSets.sourceLink")}</SmartLink></span>
        </p>
      </div>
      <NextStep current={1} title={t("site.steps.next", { number: 2, name: t("site.menu.evaluations") })} text={t("site.steps.toTest")}>
        <SmartLink to="/evaluations" className={s.primary}>{t("site.menu.evaluations")}</SmartLink>
      </NextStep>
    </div>
  );
}
