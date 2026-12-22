import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { ArrowRight, Info, Trophy, Wallet, type LucideIcon } from "lucide-react";
import { usePlatformLeaderboard } from "../../hooks/usePlatform";
import { scriptLang } from "../../lib/script";
import type { Evaluation, RankingPreview, Recommendation } from "../../types/platform";
import { formatDate } from "../studio/formUtils";
import { ModelLogo } from "./ModelName";
import { errorUnit, votesOf } from "./plainScore";
import { platformStyles as s } from "./platformStyles";
import { evaluationLink, formatCost, languageSummary, platformLanguageName, statusLabel, taskLabel } from "./platformUtils";
import { RankingChart, WithSkill, type RankingRow } from "./RankingChart";
import { bestValueOf, chartScale, isTranscription, itemCount, judgedBy, rankingMethod, resultLanguage, sameAnswer, transcriptionKind } from "./rankings";
import { tagLabel } from "./termNames";

const ranked = (evaluation: Evaluation) => (evaluation.can_view_results ? evaluation.top_performing : null);

/** The best AIs that came with the list. An older server sends only the first. */
function previewOf(evaluation: Evaluation): Pick<RankingPreview, "metric_label" | "higher_is_better" | "run_id"> & { rows: RankingRow[] } {
  const method = rankingMethod(evaluation);
  if (evaluation.ranking_preview?.method === method && evaluation.ranking_preview.rows.length) return evaluation.ranking_preview;
  const top = evaluation.top_performing;
  const metric = top?.metric_label ?? "";
  return { metric_label: metric, higher_is_better: !errorUnit(metric), rows: top ? [{ ...top, rank: 1 }] : [] };
}

const resultsLink = (evaluation: Evaluation) => {
  const method = rankingMethod(evaluation);
  const run = evaluation.ranking_preview?.method === method ? evaluation.ranking_preview.run_id : null;
  return evaluationLink("/evaluations", evaluation.id, { method, ...(run ? { run_id: run } : {}) });
};

/** The task and the language of a test. A transcription is named by its
 *  material, as on its tab, and has one language, whatever else the test records. */
function taskAndLanguage(evaluation: Evaluation, t: TFunction): [string, string] {
  const language = resultLanguage(evaluation);
  const transcription = isTranscription(evaluation.task);
  return [
    transcription ? t(transcriptionKind(evaluation.task)) : taskLabel(evaluation.task, evaluation.task_names),
    !language ? t("site.find.notRecorded") : transcription ? platformLanguageName(language) : languageSummary(evaluation),
  ];
}

/** Who graded, when, with how many items, and how many AIs; ``shown`` when only the best are listed. */
function Evidence({ evaluation, shown }: { evaluation: Evaluation; shown?: number }) {
  const { t } = useTranslation();
  const summary = evaluation.result_summary?.method === rankingMethod(evaluation) ? evaluation.result_summary : null;
  const items = itemCount(evaluation);
  return (
    <p className="text-xs leading-5 text-neutral-600 dark:text-neutral-400">
      {[
        t(judgedBy(evaluation)),
        summary?.evaluated_at ? t("site.find.card.date", { date: formatDate(summary.evaluated_at) }) : t("site.find.card.noDate"),
        items ? t("site.find.card.items", { count: items }) : t("platform.leaderboards.itemCountMissing"),
        !summary?.entry_count ? "" : shown && shown < summary.entry_count
          ? t("site.find.chart.best", { shown, total: summary.entry_count })
          : t("platform.find.compared", { count: summary.entry_count }),
      ].filter(Boolean).join(" · ")}
    </p>
  );
}

function Tags({ evaluation }: { evaluation: Evaluation }) {
  const { t } = useTranslation();
  if (!evaluation.tags.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-1" aria-label={t("site.find.card.context")}>
      {evaluation.tags.slice(0, 4).map((tag) => (
        <li key={tag} className="rounded-md border border-neutral-200 px-1.5 py-0.5 text-xs text-neutral-600 dark:border-neutral-700 dark:text-neutral-400">
          {tagLabel(tag, evaluation.tag_names?.[tag])}
        </li>
      ))}
    </ul>
  );
}

/** Why a ranking can still change: the test is not completed, or the best AI has few votes. */
function Unsettled({ evaluation, early }: { evaluation: Evaluation; early: boolean }) {
  const { t } = useTranslation();
  const summary = evaluation.result_summary?.method === rankingMethod(evaluation) ? evaluation.result_summary : null;
  const open = summary && summary.status !== "completed" ? statusLabel(summary) : "";
  const words = [open, early ? t("platform.ranking.earlyResult") : ""].filter(Boolean).join(" · ");
  if (!words) return null;
  return (
    <span className="rounded-full bg-saffron-50 px-2 py-0.5 text-xs font-medium text-saffron-800 dark:bg-saffron-950/40 dark:text-saffron-300">
      {words}
    </span>
  );
}

/** One part of the row above the chart: a label, and what stands under it. */
function Part({ label, icon: Icon, tone, className = "", children }: {
  label: string;
  icon: LucideIcon;
  tone: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <p className={`mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${tone}`}>
        <Icon size={14} aria-hidden="true" />
        {label}
      </p>
      {children}
    </div>
  );
}

const TOP = "text-primary-800 dark:text-primary-200";
const VALUE = "text-saffron-800 dark:text-saffron-200";
/** The thin line between two parts, where they stand side by side. On a
 *  phone these parts come after the bars, so that the bars are in sight. */
const BESIDE = "max-lg:order-last lg:border-l lg:border-neutral-200 lg:pl-6 dark:lg:border-neutral-700";

const LINE = "mt-1 text-sm text-neutral-700 dark:text-neutral-300";

/** The name of a picked AI, large, with its logo and its skill. */
function PickedName({ evaluation, pick }: { evaluation: Evaluation; pick: Recommendation }) {
  return (
    <>
      <p lang={scriptLang(pick.name)} className="flex items-start gap-2.5 font-display text-2xl/7 font-bold tracking-tight text-neutral-950 lg:text-3xl/9 dark:text-neutral-50">
        <ModelLogo name={pick.name} modelId={pick.model_id} method={rankingMethod(evaluation)} className="mt-0.5 !size-6 lg:mt-1 lg:!size-7" />
        <span className="min-w-0 [overflow-wrap:anywhere]">{pick.name}</span>
      </p>
      <WithSkill row={pick} className="mt-1 text-sm" />
    </>
  );
}

/** The ranking that leads a task: its picks, and every AI as a bar. */
export function MainRanking({ evaluation, whatWorks }: {
  evaluation: Evaluation;
  /** Where people share how they use AI for this task. */
  whatWorks: string;
}) {
  const { t } = useTranslation();
  const method = rankingMethod(evaluation);
  const preview = previewOf(evaluation);
  const full = usePlatformLeaderboard(evaluation.id, method, evaluation.can_view_results, method === "ai" ? preview.run_id : null);
  const listed = ranked(evaluation);
  if (!listed) return null;
  // The list's first three stand in until the whole ranking is here, and
  // stay if it cannot be loaded.
  const board = full.data?.rows.length ? full.data : preview;
  const [first, second] = [...board.rows].sort((a, b) => a.rank - b.rank);
  // The whole ranking can be newer than the list: then its best AI counts,
  // and the list's Best value may be out of date.
  const newer = Boolean(full.data?.rows.length) && !sameAnswer(first, listed);
  /** A pick with the numbers of the ranking drawn below it. */
  const current = (pick: Recommendation): Recommendation => ({ ...pick, ...board.rows.find((row) => sameAnswer(row, pick)) });
  const top: Recommendation = newer ? { ...listed, ...first } : current(listed);
  const costShown = !evaluation.cost_note && !full.data?.cost_note && full.data?.candidate_cost_complete !== false;
  const listedValue = costShown && !newer ? bestValueOf(evaluation) : null;
  const value = listedValue && current(listedValue);
  const same = Boolean(value && sameAnswer(top, value));
  const noValue = !costShown ? "site.find.card.noValueCost" : method === "script" ? "site.find.card.noValueScript" : "site.find.card.noValueRule";
  const votes = votesOf(method, top.sample_count);
  const scale = chartScale(board.rows.map((row) => row.score), board.metric_label, board.higher_is_better);
  const lead = second && !full.isPending ? scale.lead(first.score, second.score) : "";
  const cost = (pick: Recommendation) => (costShown && pick.avg_cost_usd != null ? t("site.find.card.cost", { cost: formatCost(pick.avg_cost_usd) }) : "");
  const [task, language] = taskAndLanguage(evaluation, t);
  const titleId = `ranking-${evaluation.id}`;
  return (
    <article aria-labelledby={titleId} className={`${s.card} p-4 sm:p-6`}>
      <h3 className="font-display text-xl/7 font-bold text-neutral-950 lg:flex lg:flex-wrap lg:items-baseline lg:gap-x-3 [&:lang(bo)]:leading-9 dark:text-neutral-50">
        <span>{task}</span>{" "}
        <span className="block break-words font-sans text-sm font-normal text-neutral-600 dark:text-neutral-400">
          {language} · <span id={titleId} lang={scriptLang(evaluation.name)}>{evaluation.name}</span>
        </span>
      </h3>
      <div className={`mt-4 grid gap-x-6 gap-y-5 lg:gap-y-6 ${value && !same ? "lg:grid-cols-3" : "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"}`}>
        <Part label={t("site.find.topPerformance")} icon={Trophy} tone={TOP}>
          <PickedName evaluation={evaluation} pick={top} />
          <p className={`${LINE} flex flex-wrap items-center gap-x-2`}>
            <span>{[lead, votes.text, cost(top)].filter(Boolean).join(" · ")}</span>
            <Unsettled evaluation={evaluation} early={votes.early} />
          </p>
          {same && (
            <p className={`mt-1 flex items-center gap-1.5 text-sm font-medium ${VALUE}`}>
              <Wallet size={14} aria-hidden="true" />
              {t("site.find.card.alsoValue")}
            </p>
          )}
        </Part>
        {value && !same && (
          <Part label={t("site.find.bestValue")} icon={Wallet} tone={VALUE} className={BESIDE}>
            <PickedName evaluation={evaluation} pick={value} />
            <p className={LINE}>{[scale.below(value.score, top.score), votesOf(method, value.sample_count).text, cost(value)].filter(Boolean).join(" · ")}</p>
            <p className="mt-0.5 text-xs leading-5 text-neutral-600 dark:text-neutral-400">{t("site.find.card.valueRule")}</p>
          </Part>
        )}
        <Part label={t("site.find.aboutTest")} icon={Info} tone="text-neutral-600 dark:text-neutral-400" className={BESIDE}>
          <Evidence evaluation={evaluation} />
          {!value && <p className="text-xs leading-5 text-neutral-600 dark:text-neutral-400">{t(noValue)}</p>}
          <Tags evaluation={evaluation} />
        </Part>
        <div className="min-w-0 lg:col-span-full">
          <RankingChart name={evaluation.name} rows={board.rows} total={Math.max(board.rows.length, evaluation.result_summary?.method === method ? evaluation.result_summary.entry_count ?? 0 : 0)}
            loading={full.isPending} metric={board.metric_label} higherIsBetter={board.higher_is_better} method={method} costShown={costShown} value={value} />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1">
        <Link to={resultsLink(evaluation)} className={s.secondaryButton}>
          {t("site.find.fullResults")}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
        <Link to={whatWorks} className={`${s.textButton} !px-0`}>{t("site.find.learnOthers")}</Link>
      </div>
    </article>
  );
}

/** One test as a small ranking: its best three AIs. The whole card opens the
 *  full results, with the questions, the method and the Best value rule. */
export function RankingCard({ evaluation }: { evaluation: Evaluation }) {
  const { t } = useTranslation();
  const method = rankingMethod(evaluation);
  const top = ranked(evaluation);
  const { rows: all, metric_label, higher_is_better } = previewOf(evaluation);
  const rows = top ? [...all].sort((a, b) => a.rank - b.rank).slice(0, 3) : [];
  // Numbers only: bars of three AIs beside those of another test would look like one scale.
  const scale = chartScale(rows.map((row) => row.score), metric_label, higher_is_better);
  const value = bestValueOf(evaluation);
  const same = Boolean(top && value && sameAnswer(top, value));
  const early = Boolean(top && votesOf(method, top.sample_count).early);
  const open = evaluation.result_summary?.method === method && evaluation.result_summary.status !== "completed";
  const titleId = `evaluation-${evaluation.id}`;
  return (
    <article aria-labelledby={titleId}
      className="group relative flex flex-col p-4 transition-colors focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary-500 hover:bg-neutral-50 sm:p-5 dark:hover:bg-neutral-800">
      <p className="sharp-label mb-1.5 !text-xs text-neutral-600 dark:text-neutral-400">{taskAndLanguage(evaluation, t).join(" · ")}</p>
      <h3 id={titleId} lang={scriptLang(evaluation.name)}
        className="line-clamp-2 break-words text-base font-semibold leading-snug text-neutral-950 dark:text-neutral-50">
        {/* The link covers the card, so the whole card opens the results. */}
        <Link to={resultsLink(evaluation)} className="after:absolute after:inset-0 focus-visible:outline-none">
          {evaluation.name}
        </Link>
      </h3>
      {top ? (
        <>
          <p className="mb-2 mt-3 text-xs leading-5 text-neutral-600 dark:text-neutral-400">
            {scale.metric} · {t(scale.higherIsBetter ? "platform.ranking.higherIsBetter" : "platform.ranking.lowerIsBetter")}
          </p>
          <ol className="space-y-2">
            {rows.map((row, index) => (
              <li key={`${row.configuration_id ?? row.model_id}-${row.rank}-${row.name}`}
                className={`grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-start gap-x-2 text-sm/5 text-neutral-900 dark:text-neutral-100 ${index === 0 ? "font-semibold" : ""}`}>
                <ModelLogo name={row.name} modelId={row.model_id} method={method} />
                <span lang={scriptLang(row.name)} className="min-w-0 break-words">
                  <span>{row.name}</span>
                  <WithSkill row={row} />
                </span>
                <span className="tabular-nums">{scale.text(row.score)}</span>
              </li>
            ))}
          </ol>
          {(value || early || open) && (
            <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-saffron-800 dark:text-saffron-200">
              {value && <Wallet size={14} aria-hidden="true" />}
              {value && (same ? <span className="font-medium">{t("site.find.card.alsoValue")}</span> : <>
                <span className="font-semibold">{t("site.find.bestValue")}</span>
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <ModelLogo name={value.name} modelId={value.model_id} method={method} />
                  <span lang={scriptLang(value.name)} className="min-w-0 break-words text-neutral-800 dark:text-neutral-200">{value.name}</span>
                </span>
                {value.avg_cost_usd != null && <span className="text-neutral-600 dark:text-neutral-400">{t("site.find.card.cost", { cost: formatCost(value.avg_cost_usd) })}</span>}
              </>)}
              <Unsettled evaluation={evaluation} early={early} />
            </p>
          )}
        </>
      ) : (
        <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">
          {evaluation.can_view_results ? t("platform.ranking.noRankedResults") : t("platform.shared.teamResults")}
        </p>
      )}
      <Tags evaluation={evaluation} />
      <div className="mt-auto flex items-end justify-between gap-3 pt-3">
        <Evidence evaluation={evaluation} shown={rows.length} />
        <ArrowRight size={15} aria-hidden="true"
          className="mb-0.5 shrink-0 text-primary-600 transition-transform group-hover:translate-x-0.5 dark:text-primary-300" />
      </div>
    </article>
  );
}
