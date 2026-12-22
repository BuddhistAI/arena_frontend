// Exam papers for AI at /tests (once called Tests, and before that Benchmarks): question papers, and papers with an
// answer key, as cards of one size (designs: docs/designs/2026-12-21-tests-page.md, docs/designs/2026-12-22-three-steps.md).
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, Plus, Search } from "lucide-react";
import { useLocation, useSearchParams } from "react-router-dom";
import { Section, SmartLink } from "../components/about/AboutUI";
import { KNOWLEDGE_BASE_TEST_SETS_URL, card, h3, muted, softCard } from "../components/about/aboutStyles";
import { formStyles, safeExternalUrl } from "../components/studio/formUtils";
import { useIsAdmin } from "../hooks/useCommunity";
import {
  KEY_SECTIONS,
  SECTION_ANCHOR,
  WITH_KEY_ANCHOR,
  newPaperLink,
  paperStudioLink,
  sectionOf,
  setStudioLink,
  type SectionId,
} from "../data/testSets/sections";
import { NextStep, StepCount, StepLine } from "../components/Steps";
import {
  EXAM_PAPERS,
  LINEAGES,
  TEST_SETS,
  type ExamPaper,
  type TestSet,
} from "../data/testSets";

/** Two rows of cards first, then more. */
const PAPER_START = 6;
const PAPER_STEP = 12;

/** A text link in the header, as tall as a button for a finger. */
const headerLink = "inline-flex min-h-11 items-center font-medium text-primary-700 hover:underline dark:text-primary-300";

/** Where an old `kind` link opens the page. */
const KIND_SECTION: Record<string, SectionId> = { "exam-papers": "exam", "expert-questions": "knowledge", combined: "knowledge" };

/** Stages from the most used to the least used: the knowledge base's own `use` words. */
const STAGE_ORDER = ["leaderboard", "external-leaderboard", "imported", "pilot", "building", "not-started", "planned", "listed"];
const stageRank = (use: string) => (STAGE_ORDER.indexOf(use) + 1 || STAGE_ORDER.length + 1);

/** The lineage of a Tibetan exam collection, to show its papers. */
const lineageOf = (set: TestSet) =>
  set.kind === "exam-papers" ? LINEAGES.find(({ lineage }) => set.detail?.startsWith(lineage))?.lineage : undefined;

const fold = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();

/** Access words that need no explanation after them. */
const PLAIN_ACCESS = ["private", "none-yet"];
const ACCESS_TONE: Record<string, Tone> = {
  open: "good", "open-nc": "good", free: "lapis", gated: "planned", private: "neutral", "none-yet": "neutral",
};
const USE_TONE: Record<string, Tone> = {
  leaderboard: "lapis", "external-leaderboard": "lapis", imported: "lapis", pilot: "planned", building: "planned",
};

type Tone = "planned" | "lapis" | "good" | "neutral";
/** A badge whose words may wrap on a narrow card. */
function Pill({ tone, title, children }: { tone: Tone; title?: string; children: string }) {
  const color = {
    planned: "bg-saffron-100 text-saffron-800 dark:bg-saffron-900/60 dark:text-saffron-200",
    lapis: "bg-primary-100 text-primary-800 dark:bg-primary-900/60 dark:text-primary-200",
    good: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200",
    neutral: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
  }[tone];
  return <span title={title} className={`inline-flex w-fit rounded-md px-2 py-0.5 text-xs font-semibold ${color}`}>{children}</span>;
}

function useLabels() {
  const { t } = useTranslation();
  return {
    kind: (id: string) => t(`testSets.kinds.${id}`, { defaultValue: id }),
    access: (id: string) => t(`testSets.access.${id}`, { defaultValue: id }),
    accessHint: (id: string) => t(`testSets.accessHint.${id}`, { defaultValue: "" }),
    use: (id: string) => t(`testSets.use.${id}`, { defaultValue: id }),
    tradition: (id: string) => t(`testSets.traditionNames.${id}`, { defaultValue: id }),
    lineage: (id: string) => t(`testSets.papers.lineages.${id}`, { defaultValue: id }),
    format: (id: string) => t(`testSets.papers.formats.${id}`, { defaultValue: id }),
  };
}

function Fact({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">{label}</dt>
      <dd className="text-sm leading-6 text-neutral-800 dark:text-neutral-200">{value}</dd>
    </div>
  );
}

const grid = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

function TestSetCard({ set, onShowPapers }: { set: TestSet; onShowPapers?: (lineage: string) => void }) {
  const { t } = useTranslation();
  const label = useLabels();
  const url = safeExternalUrl(set.url);
  const where = safeExternalUrl(set.where);
  const traditions = set.traditions.map(label.tradition).join(", ");
  const lineage = lineageOf(set);
  const parts = set.kind === "combined" ? TEST_SETS.filter((part) => part.buddhistbench) : [];
  const studio = setStudioLink(set);
  return (
    <li className={`${card} h-full gap-3`}>
      <div>
        <h4 className={h3}>{url ? <SmartLink to={url}>{set.name}</SmartLink> : set.name}</h4>
        <p className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-400">
          {set.languages?.join(", ")}
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Pill tone={USE_TONE[set.use] ?? "neutral"}>{label.use(set.use)}</Pill>
        <Pill tone={ACCESS_TONE[set.access] ?? "neutral"} title={label.accessHint(set.access)}>{label.access(set.access)}</Pill>
      </div>
      {set.size && <p className="text-sm leading-6">{set.size}</p>}
      {set.missing && (
        <p className="rounded-lg bg-saffron-50 px-3 py-2 text-sm leading-6 text-saffron-900 dark:bg-saffron-900/30 dark:text-saffron-100">
          <b>{t("testSets.sets.missing")}:</b> {set.missing}
        </p>
      )}
      <div className="mt-auto flex flex-col gap-2">
        {lineage && onShowPapers && (
          <button type="button" className={`${formStyles.secondary} w-fit`} onClick={() => onShowPapers(lineage)}>
            {t("testSets.papers.showThese")}
          </button>
        )}
        {studio && (
          <div>
            <SmartLink to={studio} className={formStyles.secondary}>{t("testSets.card.testWith")}</SmartLink>
            <p className="mt-1.5 text-xs leading-5 text-neutral-600 dark:text-neutral-400">{t("testSets.card.testWithHint")}</p>
          </div>
        )}
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-primary-700 dark:text-primary-300 [&::-webkit-details-marker]:hidden">
            <ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden="true" />
            {t("testSets.card.details")}
          </summary>
          <dl className="grid gap-2 pb-1">
            <Fact label={t("testSets.card.kind")} value={label.kind(set.kind)} />
            <Fact label={t("testSets.sets.format")} value={set.format} />
            <Fact label={t("testSets.sets.level")} value={set.level} />
            <Fact label={t("testSets.sets.madeBy")} value={set.made_by} />
            <Fact label={t("testSets.sets.license")} value={set.license} />
            <Fact label={t("testSets.sets.traditions")} value={traditions} />
            <Fact label={t("testSets.card.access")} value={PLAIN_ACCESS.includes(set.access) ? label.access(set.access) : [label.access(set.access), label.accessHint(set.access)].filter(Boolean).join(": ")} />
          </dl>
          {parts.length > 0 && (
            <>
              <h5 className="mt-2 text-sm font-semibold">{t("testSets.bench.partsTitle")}</h5>
              <ul className="mt-1 space-y-1 text-sm">
                {parts.map((part) => (
                  <li key={part.name}>
                    {part.name} · {t(`testSets.bench.state.${part.buddhistbench}`, { defaultValue: part.buddhistbench })}
                  </li>
                ))}
              </ul>
            </>
          )}
          {where && (
            <p className="mt-2 text-sm"><SmartLink to={where}>{t("testSets.card.where")}</SmartLink></p>
          )}
        </details>
      </div>
    </li>
  );
}

function PaperCard({ paper, team }: { paper: ExamPaper; team: boolean }) {
  const { t, i18n } = useTranslation();
  const label = useLabels();
  const tibetanFirst = i18n.language === "bo";
  const institution = tibetanFirst ? paper.institution_bo || paper.institution : paper.institution || paper.institution_bo;
  const years = [paper.year_of_study, paper.exam_year ? t("testSets.papers.examYear", { year: paper.exam_year }) : null, team && paper.format ? label.format(paper.format) : null]
    .filter(Boolean).join(" · ");
  const name = paper.subject
    ? t("testSets.papers.evalName", { id: paper.id, subject: paper.subject })
    : paper.title
      ? t("testSets.papers.evalName", { id: paper.id, subject: paper.title })
      : t("testSets.papers.evalNameLineage", { id: paper.id, lineage: label.lineage(paper.lineage) });
  return (
    <li className={`${card} h-full gap-2`}>
      <p className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
        {label.lineage(paper.lineage)} · <span className="font-mono">{paper.id}</span>
      </p>
      {paper.subject ? (
        <>
          <h3 className={h3}>{paper.subject}</h3>
          {paper.title && <p lang="bo" className="font-bo line-clamp-2 text-base leading-7">{paper.title}</p>}
        </>
      ) : paper.title ? (
        <h3 lang="bo" className={`${h3} font-bo line-clamp-2 font-normal leading-8`}>{paper.title}</h3>
      ) : (
        <h3 className={`${h3} text-neutral-500 dark:text-neutral-400`}>{t("testSets.papers.noTitle")}</h3>
      )}
      {institution && <p className="text-sm leading-6" lang={institution === paper.institution_bo ? "bo" : undefined}>{institution}</p>}
      {years && <p className={muted}>{years}</p>}
      {team && paper.note && (
        <p className="rounded-lg bg-saffron-50 px-3 py-2 text-sm leading-6 text-saffron-900 dark:bg-saffron-900/30 dark:text-saffron-100">{paper.note}</p>
      )}
      {team && !paper.note && (
        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          <SmartLink to={paperStudioLink("human", name)} className={formStyles.primary}>{t("testSets.papers.gradePeople")}</SmartLink>
          <SmartLink to={paperStudioLink("ai", name)} className={formStyles.secondary}>{t("testSets.papers.gradeAi")}</SmartLink>
        </div>
      )}
    </li>
  );
}

function QuestionPapers({ sets, papers, searching, team }: { sets: TestSet[]; papers: ExamPaper[]; searching: boolean; team: boolean }) {
  const { t } = useTranslation();
  const label = useLabels();
  const [params, setParams] = useSearchParams();
  const lineage = params.get("lineage") || "all";
  const [limit, setLimit] = useState(PAPER_START);
  // A search looks in every lineage.
  const inLineage = papers.filter((paper) => searching || lineage === "all" || paper.lineage === lineage);
  const shown = searching ? inLineage : inLineage.slice(0, limit);
  const select = (value: string, move = false) => {
    setLimit(PAPER_START);
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value === "all") next.delete("lineage");
      else next.set("lineage", value);
      // A collection's papers are all its papers, so the search ends.
      if (move) next.delete("q");
      return next;
    }, { replace: true });
    if (move) document.getElementById("papers-we-hold")?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };
  return (
    <Section id={SECTION_ANCHOR.exam} title={t("testSets.sections.exam")}>
      <p className={`${muted} -mt-3`}>{t("testSets.sections.examText")}</p>
      {papers.length > 0 && (
        <div id="papers-we-hold" className="flex scroll-mt-6 flex-col gap-4">
          <p className={muted}>{t("testSets.papers.count", { count: papers.length })} · {t("testSets.papers.notPublic")}</p>
          {/* On phones one row that scrolls sideways, so the first paper stays near the top. */}
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" role="group" aria-label={t("testSets.papers.lineageLabel")}>
            {!searching && LINEAGES.map(({ lineage: id }) => {
              const count = papers.filter((paper) => paper.lineage === id).length;
              if (!count) return null;
              return (
                <button key={id} type="button" aria-pressed={lineage === id} onClick={() => select(lineage === id ? "all" : id)}
                  className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors ${lineage === id ? "border-primary-600 bg-primary-600 text-white dark:border-primary-400 dark:bg-primary-400 dark:text-neutral-950" : "border-neutral-200 bg-white hover:border-primary-300 dark:border-neutral-700 dark:bg-neutral-900"}`}>
                  {label.lineage(id)} {count}
                </button>
              );
            })}
            {!searching && lineage !== "all" && (
              <button type="button" className={`${formStyles.quiet} shrink-0 whitespace-nowrap`} onClick={() => select("all")}>{t("testSets.papers.all")}</button>
            )}
          </div>
          {team && <p className="rounded-lg bg-primary-50 px-3 py-2 text-sm leading-6 dark:bg-primary-950/40">{t("testSets.papers.team")}</p>}
          <ul className={grid} aria-label={t("testSets.sections.exam")}>
            {shown.map((paper) => <PaperCard key={paper.id} paper={paper} team={team} />)}
          </ul>
          {shown.length < inLineage.length && (
            <div>
              <button type="button" className={formStyles.secondary} onClick={() => setLimit(limit + PAPER_STEP)}>
                {t("testSets.papers.showMore")}
              </button>
            </div>
          )}
        </div>
      )}
      {!team && (
        <p className="text-sm leading-6">
          {t("testSets.papers.notOpen")}{" "}
          <SmartLink to="/partners#join">{t("site.tests.sharePapers")}</SmartLink>
        </p>
      )}
      {sets.length > 0 && (
        <>
          <h3 className={`${h3} text-xl`}>{t("testSets.papers.collections")}</h3>
          <ul className={grid}>
            {sets.map((set) => <TestSetCard key={set.name} set={set} onShowPapers={(id) => select(id, true)} />)}
          </ul>
        </>
      )}
    </Section>
  );
}

function WithAnswerKey({ sets }: { sets: TestSet[] }) {
  const { t } = useTranslation();
  return (
    <Section id={WITH_KEY_ANCHOR} title={<span className="flex flex-wrap items-center gap-3">{t("testSets.sections.withKey")} <Pill tone="lapis">{t("testSets.sections.benchmark")}</Pill></span>}>
      <p className={`${muted} -mt-3`}>{t("testSets.sections.withKeyText")}</p>
      {KEY_SECTIONS.map((id) => {
        const part = sets.filter((set) => sectionOf(set) === id);
        if (!part.length) return null;
        return (
          <div key={id} id={SECTION_ANCHOR[id]} className="flex scroll-mt-6 flex-col gap-4 pt-2">
            <h3 className={`${h3} flex items-baseline gap-2 text-xl`}>
              {t(`testSets.sections.${id}`)}
              <span className={`${muted} font-normal`}>{t("testSets.sets.count", { count: part.length })}</span>
            </h3>
            <ul className={grid}>
              {part.map((set) => <TestSetCard key={set.name} set={set} />)}
            </ul>
          </div>
        );
      })}
    </Section>
  );
}

/** The kinds of answers of a paper with an answer key: who checks them, and the task Studio starts with. */
const ANSWER_KINDS = [
  { method: "ai", text: "testSets.create.writtenText", kinds: [
    { task: "question_answer", label: "testSets.create.written" }, { task: "translation", label: "testSets.create.translations" },
  ] },
  { method: "script", text: "testSets.create.exactText", kinds: [
    { task: "question_answer", label: "testSets.create.exact" }, { task: "ocr", label: "testSets.create.pages" },
    { task: "transcription", label: "testSets.create.recordings" },
  ] },
] as const;

function CreatePaper() {
  const { t } = useTranslation();
  return (
    <Section id="create" title={t("testSets.create.title")}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className={`${card} h-full gap-2`}>
          <h3 className={h3}>{t("testSets.create.questions")}</h3>
          <p className={muted}>{t("testSets.create.questionsText")}</p>
          <div className="mt-auto pt-2">
            <SmartLink to={newPaperLink("human", "question_answer")} className={formStyles.primary}>{t("testSets.create.start")}</SmartLink>
          </div>
        </div>
        <div className={`${card} h-full gap-2`}>
          <h3 className={`${h3} flex flex-wrap items-center gap-2`}>{t("testSets.create.withKey")} <Pill tone="lapis">{t("testSets.sections.benchmark")}</Pill></h3>
          <p className={muted}>{t("testSets.create.withKeyText")}</p>
          {ANSWER_KINDS.map(({ method, text, kinds }) => (
            <div key={method}>
              <ul className="flex flex-wrap gap-x-5">
                {kinds.map(({ task, label }) => (
                  <li key={label}>
                    <SmartLink to={newPaperLink(method, task)} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-700 underline-offset-2 hover:underline dark:text-primary-300">{t(label)}</SmartLink>
                  </li>
                ))}
              </ul>
              <p className={muted}>{t(text)}</p>
            </div>
          ))}
        </div>
      </div>
      <p className="max-w-3xl text-sm leading-6">{t("testSets.create.after")}</p>
      <p className="flex flex-wrap gap-x-5 text-sm">
        <SmartLink to="/evaluations/help" className={headerLink}>{t("site.tabs.help")}</SmartLink>
        <SmartLink to="/partners#join" className={headerLink}>{t("testSets.create.list")}</SmartLink>
      </p>
    </Section>
  );
}

export default function TestSets() {
  const { t } = useTranslation();
  const label = useLabels();
  const team = useIsAdmin();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const terms = fold(query).trim().split(/\s+/).filter(Boolean);
  const matches = (text: (string | number | null | undefined)[]) => {
    const haystack = fold(text.filter(Boolean).join(" "));
    return terms.every((term) => haystack.includes(term));
  };
  // A few hundred entries: filtering on each render is cheap.
  const sets = TEST_SETS
    .filter((set) => matches([set.name, set.detail, set.level, set.made_by, set.format, set.size, ...(set.languages ?? []),
      ...set.traditions, ...set.traditions.map(label.tradition), label.kind(set.kind), label.use(set.use)]))
    .sort((a, b) => stageRank(a.use) - stageRank(b.use));
  const papers = EXAM_PAPERS.filter((paper) => matches([paper.id, paper.title, paper.subject, paper.institution,
    paper.institution_bo, paper.lineage, label.lineage(paper.lineage), paper.year_of_study, paper.exam_year]));
  const collections = sets.filter((set) => sectionOf(set) === "exam");
  const withKey = sets.filter((set) => sectionOf(set) !== "exam");
  const setQuery = (value: string) => setParams((current) => {
    const next = new URLSearchParams(current);
    if (value) next.set("q", value);
    else next.delete("q");
    return next;
  }, { replace: true });

  // An old link with `kind` opens the page at its section; a link from another
  // page can name a part of this one, such as #create.
  const kind = params.get("kind");
  const { hash } = useLocation();
  useEffect(() => {
    const section = kind ? KIND_SECTION[kind] : undefined;
    if (section) document.getElementById(SECTION_ANCHOR[section])?.scrollIntoView?.({ block: "start" });
  }, [kind]);
  // On its own, so that a search, which drops the hash, does not move the page.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: "start" });
  }, [hash]);

  const questionPapers = collections.length + papers.length > 0;
  const parts = [
    ...(questionPapers ? [{ anchor: SECTION_ANCHOR.exam, label: "testSets.sections.exam" }] : []),
    ...(withKey.length ? [{ anchor: WITH_KEY_ANCHOR, label: "testSets.sections.withKey" }] : []),
  ];
  return (
    <div className="page-frame mx-auto w-full max-w-6xl px-4 pb-16 pt-3 text-neutral-900 sm:px-6 sm:pt-5 lg:px-8 lg:pt-8 dark:text-neutral-100">
      <StepLine current={1} className="max-sm:hidden" />
      <header className="mb-1 flex flex-col gap-3 pb-2 pt-1 sm:mb-0 sm:pb-6">
        <div>
          <StepCount current={1} />
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t("site.tests.title")}</h1>
        </div>
        {/* On phones the two section names below say what the page holds. */}
        <p className="hidden max-w-3xl text-base leading-relaxed text-neutral-600 sm:block dark:text-neutral-400">{t("site.tests.intro")}</p>
        <div className="flex flex-wrap gap-2">
          <a href="#create" className={formStyles.primary}><Plus size={17} aria-hidden="true" />{t("site.steps.createPaper")}</a>
          {/* On phones this link is under the question papers. */}
          <SmartLink to="/partners#join" className={`${formStyles.secondary} max-sm:hidden`}>{t("site.tests.sharePapers")}</SmartLink>
        </div>
        <p className="hidden items-center gap-x-5 text-sm sm:flex sm:flex-wrap">
          <SmartLink to="/evaluations/help" className={headerLink}>{t("site.tabs.help")}</SmartLink>
          <span className="text-neutral-600 dark:text-neutral-400">
            {t("site.tests.oldBookmark")}{" "}
            <SmartLink to="/evaluate" className={headerLink}>{t("site.tabs.grade")}</SmartLink>
          </span>
        </p>
      </header>

      {/* On phones one row that scrolls sideways and runs to the screen edge,
          so a cut button shows that more follow. */}
      <nav aria-label={t("testSets.sections.label")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 pt-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-4">
        {parts.map(({ anchor, label: name }) => (
          <a key={anchor} href={`#${anchor}`}
            className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border border-neutral-200 bg-white px-4 text-sm font-medium hover:border-primary-300 dark:border-neutral-700 dark:bg-neutral-900">
            {t(name)}
          </a>
        ))}
      </nav>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-3.5 size-5 text-neutral-400" aria-hidden />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
          placeholder={t("testSets.search.label")} aria-label={t("testSets.search.label")} className={`${formStyles.input} pl-11`} />
      </div>

      <p className="sr-only" aria-live="polite">
        {terms.length > 0 && t("testSets.search.found", { count: sets.length + papers.length })}
      </p>
      {parts.length === 0 && (
        <div className={`${softCard} mt-6 items-start`}>
          <p className={muted}>{t("testSets.search.empty")}</p>
          <button type="button" className={formStyles.secondary} onClick={() => setQuery("")}>{t("testSets.search.clear")}</button>
        </div>
      )}
      {questionPapers && <QuestionPapers sets={collections} papers={papers} searching={terms.length > 0} team={team} />}
      {withKey.length > 0 && <WithAnswerKey sets={withKey} />}
      <CreatePaper />

      <Section>
        <div className={`${softCard} sm:flex-row sm:items-center sm:justify-between`}>
          <div className="flex flex-col gap-1">
            <h2 className={h3}>{t("testSets.partners.title")}</h2>
            <p className={muted}>{t("testSets.partners.body")}</p>
          </div>
          <SmartLink to="/partners" className={formStyles.primary}>
            {t("testSets.partners.link")}
          </SmartLink>
        </div>
        {/* Also in the footer; here at the end, so the tests come first. */}
        <SmartLink to="/resources" className={`${headerLink} text-sm`}>{t("site.common.projectsTools")}</SmartLink>
        <p className="text-xs text-neutral-600 dark:text-neutral-400">
          {t("testSets.source")}{" "}
          <SmartLink to={KNOWLEDGE_BASE_TEST_SETS_URL}>{t("testSets.sourceLink")}</SmartLink>
        </p>
      </Section>
      <NextStep current={1} title={t("site.steps.next", { number: 2, name: t("site.menu.evaluations") })} text={t("site.steps.toTest")}>
        <SmartLink to="/evaluations" className={formStyles.primary}>{t("site.menu.evaluations")}</SmartLink>
      </NextStep>
    </div>
  );
}
