import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import {
  Badge,
  Section,
  SmartLink,
} from "../components/about/AboutUI";
import {
  KNOWLEDGE_BASE_TEST_SETS_URL,
  card,
  h3,
  muted,
  softCard,
} from "../components/about/aboutStyles";
import { formStyles, safeExternalUrl } from "../components/studio/formUtils";
import {
  EXAM_PAPERS,
  KIND_ORDER,
  LINEAGES,
  PARTNERS,
  TEST_SETS,
  type ExamPaper,
  type TestSet,
} from "../data/testSets";

const PAPER_PREVIEW = 12;

const fold = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();

const ACCESS_TONE: Record<string, "good" | "lapis" | "planned" | "neutral"> = {
  open: "good",
  "open-nc": "good",
  free: "lapis",
  gated: "planned",
  private: "neutral",
  "none-yet": "neutral",
};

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

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className={`${card} gap-1`}>
      <span className="font-display text-3xl font-extrabold text-primary-700 dark:text-primary-300">
        {value.toLocaleString()}
      </span>
      <span className={muted}>{label}</span>
    </div>
  );
}

function Fact({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm leading-6 text-neutral-800 dark:text-neutral-200">{value}</dd>
    </div>
  );
}

function TestSetRow({ set }: { set: TestSet }) {
  const { t } = useTranslation();
  const label = useLabels();
  const url = safeExternalUrl(set.url);
  const traditions = set.traditions.map(label.tradition).join(", ");
  return (
    <li className="flex flex-col gap-3 border-b border-neutral-200 py-5 last:border-b-0 dark:border-neutral-700">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 className={h3}>
            {url ? <SmartLink to={url}>{set.name}</SmartLink> : set.name}
          </h3>
          <p className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-400">
            {label.kind(set.kind)} · {set.detail || traditions}
            {set.languages?.length ? ` · ${set.languages.join(", ")}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={ACCESS_TONE[set.access] ?? "neutral"}>
            <span title={label.accessHint(set.access)}>{label.access(set.access)}</span>
          </Badge>
          <Badge tone={set.use === "leaderboard" || set.use === "imported" ? "lapis" : "neutral"}>
            {label.use(set.use)}
          </Badge>
        </div>
      </div>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        <Fact label={t("testSets.sets.size")} value={set.size} />
        <Fact label={t("testSets.sets.format")} value={set.format} />
        <Fact label={t("testSets.sets.level")} value={set.level} />
        <Fact label={t("testSets.sets.madeBy")} value={set.made_by} />
        <Fact label={t("testSets.sets.license")} value={set.license} />
        <Fact label={t("testSets.sets.traditions")} value={traditions} />
      </dl>
      {set.missing && (
        <p className="rounded-lg bg-saffron-50 px-3 py-2 text-sm leading-6 text-saffron-900 dark:bg-saffron-900/30 dark:text-saffron-100">
          <b>{t("testSets.sets.missing")}:</b> {set.missing}
        </p>
      )}
    </li>
  );
}

function BuddhistBench() {
  const { t } = useTranslation();
  const label = useLabels();
  const bench = TEST_SETS.find((set) => set.kind === "combined" && set.name === "BuddhistBench");
  const parts = TEST_SETS.filter((set) => set.buddhistbench);
  if (!bench) return null;
  const tone = (state?: string) =>
    state === "included" ? "good" : state === "planned" ? "lapis" : "planned";
  return (
    <Section eyebrow={t("testSets.bench.eyebrow")} title={t("testSets.bench.title")}>
      <div className={`${card} gap-4 border-2 border-primary-600 p-6 dark:border-primary-400`}>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h3 className={`${h3} text-xl`}>
            {bench.url ? <SmartLink to={bench.url}>{bench.name}</SmartLink> : bench.name}
          </h3>
          <Badge tone="lapis">{label.use(bench.use)}</Badge>
        </div>
        <p className={muted}>{bench.level}</p>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Fact label={t("testSets.sets.size")} value={bench.size} />
          <Fact label={t("testSets.sets.license")} value={bench.license} />
        </dl>
        <h4 className="text-sm font-semibold">{t("testSets.bench.partsTitle")}</h4>
        <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
          {parts.map((part) => (
            <li key={part.name} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
              <span className="min-w-0">
                <span className="font-medium">{part.name}</span>
                <span className="text-neutral-600 dark:text-neutral-400">
                  {" · "}
                  {part.languages?.join(", ")}
                </span>
              </span>
              <Badge tone={tone(part.buddhistbench)}>
                {t(`testSets.bench.state.${part.buddhistbench}`, { defaultValue: part.buddhistbench })}
              </Badge>
            </li>
          ))}
        </ul>
        {bench.missing && (
          <p className="rounded-lg bg-saffron-50 px-3 py-2 text-sm leading-6 text-saffron-900 dark:bg-saffron-900/30 dark:text-saffron-100">
            <b>{t("testSets.sets.missing")}:</b> {bench.missing}
          </p>
        )}
      </div>
    </Section>
  );
}

function AllTestSets() {
  const { t } = useTranslation();
  const label = useLabels();
  const [params, setParams] = useSearchParams();
  const kind = params.get("kind") || "all";
  const query = params.get("q") || "";
  const update = (values: Record<string, string | undefined>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        Object.entries(values).forEach(([key, value]) =>
          value ? next.set(key, value) : next.delete(key),
        );
        return next;
      },
      { replace: true },
    );
  const kinds = KIND_ORDER.filter((id) => TEST_SETS.some((set) => set.kind === id));
  const terms = fold(query).trim().split(/\s+/).filter(Boolean);
  const matches = TEST_SETS.filter(
    (set) =>
      (kind === "all" || set.kind === kind) &&
      terms.every((term) =>
        fold(
          [
            set.name,
            set.detail,
            set.level,
            set.made_by,
            set.format,
            ...(set.languages ?? []),
            ...set.traditions,
            ...set.traditions.map(label.tradition),
            label.kind(set.kind),
            label.use(set.use),
          ]
            .filter(Boolean)
            .join(" "),
        ).includes(term),
      ),
  );
  return (
    <Section id="all-sets" eyebrow={t("testSets.sets.eyebrow")} title={t("testSets.sets.title")}>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-3.5 size-5 text-neutral-400"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(event) => update({ q: event.target.value || undefined })}
          placeholder={t("testSets.sets.search")}
          aria-label={t("testSets.sets.search")}
          className={`${formStyles.input} pl-11`}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex min-w-0 gap-2 overflow-x-auto pb-1 sm:flex-wrap"
          role="group"
          aria-label={t("testSets.sets.filterLabel")}
        >
          {["all", ...kinds].map((id) => (
            <button
              type="button"
              key={id}
              aria-pressed={kind === id}
              onClick={() => update({ kind: id === "all" ? undefined : id })}
              className={`min-h-11 shrink-0 rounded-full border px-3 py-2 text-sm font-medium transition-colors ${kind === id ? "border-primary-600 bg-primary-600 text-white" : "border-neutral-200 bg-white text-neutral-600 hover:border-primary-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"}`}
            >
              {id === "all" ? t("testSets.sets.all") : label.kind(id)}
            </button>
          ))}
        </div>
        <span className="text-sm text-neutral-600 dark:text-neutral-400" aria-live="polite">
          {t("testSets.sets.count", { count: matches.length })}
        </span>
      </div>
      {matches.length ? (
        <ul className={`${card} gap-0 px-5 py-0`}>
          {matches.map((set) => (
            <TestSetRow key={set.name} set={set} />
          ))}
        </ul>
      ) : (
        <div className={`${softCard} items-start`}>
          <p className={muted}>{t("testSets.sets.empty")}</p>
          <button
            type="button"
            className={formStyles.secondary}
            onClick={() => update({ q: undefined, kind: undefined })}
          >
            {t("testSets.sets.clear")}
          </button>
        </div>
      )}
    </Section>
  );
}

function PaperRow({ paper, showLineage, showInstitution }: { paper: ExamPaper; showLineage: boolean; showInstitution: boolean }) {
  const { t, i18n } = useTranslation();
  const tibetanFirst = i18n.language === "bo";
  const label = useLabels();
  const dash = <span className="text-neutral-400">—</span>;
  return (
    <tr className="border-t border-neutral-200 align-top dark:border-neutral-700">
      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-neutral-600 dark:text-neutral-400">
        {paper.id}
      </td>
      <td className="px-3 py-2.5">
        {paper.title ? (
          <span lang="bo" className="font-bo text-base leading-7">
            {paper.title}
          </span>
        ) : (
          <span className="text-neutral-500 dark:text-neutral-400">{t("testSets.papers.noTitle")}</span>
        )}
        {showLineage && (
          <span className="block text-xs text-neutral-500 dark:text-neutral-400">
            {label.lineage(paper.lineage)}
          </span>
        )}
      </td>
      <td className="px-3 py-2.5">{paper.subject || dash}</td>
      {showInstitution && (
        <td className="px-3 py-2.5">
          {paper.institution || paper.institution_bo ? (
            <>
              <span>{tibetanFirst ? paper.institution_bo || paper.institution : paper.institution || paper.institution_bo}</span>
              {paper.institution && paper.institution_bo && (
                <span lang={tibetanFirst ? undefined : "bo"} className="block text-sm text-neutral-500 dark:text-neutral-400">
                  {tibetanFirst ? paper.institution : paper.institution_bo}
                </span>
              )}
            </>
          ) : (
            <span className="text-neutral-500 dark:text-neutral-400">{t("testSets.papers.notKnown")}</span>
          )}
        </td>
      )}
      <td className="whitespace-nowrap px-3 py-2.5">{paper.year_of_study || dash}</td>
      <td className="whitespace-nowrap px-3 py-2.5">{paper.exam_year || dash}</td>
      <td className="whitespace-nowrap px-3 py-2.5">{paper.format ? label.format(paper.format) : dash}</td>
    </tr>
  );
}

function ExamPapers() {
  const { t } = useTranslation();
  const label = useLabels();
  const [params, setParams] = useSearchParams();
  const lineage = params.get("lineage") || "all";
  const [expanded, setExpanded] = useState(false);
  const papers = useMemo(
    () => EXAM_PAPERS.filter((paper) => lineage === "all" || paper.lineage === lineage),
    [lineage],
  );
  // The institution column appears once the knowledge base has the field.
  const showInstitution = EXAM_PAPERS.some((paper) => "institution" in paper);
  const shown = expanded ? papers : papers.slice(0, PAPER_PREVIEW);
  const select = (value: string) => {
    setExpanded(false);
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === "all") next.delete("lineage");
        else next.set("lineage", value);
        return next;
      },
      { replace: true },
    );
  };
  return (
    <Section id="exam-papers" eyebrow={t("testSets.papers.eyebrow")} title={t("testSets.papers.title")}>
      <p className={muted + " max-w-3xl"}>{t("testSets.papers.body")}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" role="group" aria-label={t("testSets.papers.lineageLabel")}>
        {LINEAGES.map(({ lineage: id, count }) => (
          <button
            key={id}
            type="button"
            aria-pressed={lineage === id}
            onClick={() => select(lineage === id ? "all" : id)}
            className={`flex min-h-11 flex-col items-start rounded-xl border px-4 py-3 text-left transition-colors ${lineage === id ? "border-primary-600 bg-primary-50 dark:border-primary-400 dark:bg-primary-900/40" : "border-neutral-200 bg-white hover:border-primary-300 dark:border-neutral-700 dark:bg-neutral-900"}`}
          >
            <span className="font-display text-2xl font-extrabold text-primary-700 dark:text-primary-300">{count}</span>
            <span className="text-sm font-medium">{label.lineage(id)}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-neutral-600 dark:text-neutral-400" aria-live="polite">
          {lineage === "all" ? t("testSets.papers.all") : label.lineage(lineage)} ·{" "}
          {t("testSets.papers.count", { count: papers.length })}
        </span>
        {lineage !== "all" && (
          <button type="button" className={formStyles.quiet} onClick={() => select("all")}>
            {t("testSets.papers.all")}
          </button>
        )}
      </div>
      <div
        className="overflow-x-auto rounded-xl border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900"
        role="region"
        aria-label={t("testSets.papers.title")}
        tabIndex={0}
      >
        <table className="w-full min-w-[720px] border-collapse text-left text-sm leading-6">
          <thead className="bg-neutral-100 dark:bg-neutral-800">
            <tr>
              {(["id", "title", "subject", ...(showInstitution ? ["institution"] : []), "year", "examYear", "format"] as const).map((col) => (
                <th key={col} scope="col" className="whitespace-nowrap px-3 py-2.5 font-semibold">
                  {t(`testSets.papers.col.${col}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((paper) => (
              <PaperRow key={paper.id} paper={paper} showLineage={lineage === "all"} showInstitution={showInstitution} />
            ))}
          </tbody>
        </table>
      </div>
      {papers.length > PAPER_PREVIEW && (
        <div>
          <button type="button" className={formStyles.secondary} onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
            {expanded ? t("testSets.papers.showFewer") : t("testSets.papers.showAll", { count: papers.length })}
          </button>
        </div>
      )}
    </Section>
  );
}

export default function TestSets() {
  const { t } = useTranslation();
  return (
    <div className="page-frame mx-auto w-full max-w-6xl px-4 pb-16 pt-3 text-neutral-900 sm:px-6 sm:pt-5 lg:px-8 lg:pt-8 dark:text-neutral-100">
      <header className="flex flex-col gap-3 pb-6 pt-2">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t("site.benchmarks.title")}</h1>
        <p className="max-w-3xl text-base leading-relaxed text-neutral-600 dark:text-neutral-400">{t("site.benchmarks.intro")}</p>
        <div className="flex flex-wrap gap-2">
          <SmartLink to="/studio?action=create" className={formStyles.primary}>{t("site.benchmarks.createOwn")}</SmartLink>
          <SmartLink to="/evaluations/help" className={formStyles.secondary}>{t("site.tabs.help")}</SmartLink>
          <SmartLink to="/partners" className={formStyles.secondary}>{t("site.benchmarks.sharePapers")}</SmartLink>
        </div>
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <SmartLink to="/resources" className="font-medium text-primary-700 hover:underline dark:text-primary-300">{t("site.common.projectsTools")}</SmartLink>
          <span className="text-neutral-600 dark:text-neutral-400">
            {t("site.benchmarks.oldBookmark")}{" "}
            <SmartLink to="/evaluate" className="font-medium text-primary-700 hover:underline dark:text-primary-300">{t("site.tabs.grade")}</SmartLink>
          </span>
        </p>
      </header>
      <div className="sharp-grid grid-cols-2 lg:grid-cols-4">
        <Stat value={TEST_SETS.length} label={t("testSets.stats.sets")} />
        <Stat value={EXAM_PAPERS.length} label={t("testSets.stats.papers")} />
        <Stat value={LINEAGES.length} label={t("testSets.stats.lineages")} />
        <Stat value={PARTNERS.length} label={t("testSets.stats.partners")} />
      </div>
      <BuddhistBench />
      <ExamPapers />
      <AllTestSets />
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
        <p className="text-xs text-neutral-600 dark:text-neutral-400">
          {t("testSets.source")}{" "}
          <SmartLink to={KNOWLEDGE_BASE_TEST_SETS_URL}>{t("testSets.sourceLink")}</SmartLink>
        </p>
      </Section>
    </div>
  );
}
