import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Trophy, Wallet } from "lucide-react";
import { usePlatformLeaderboard } from "../../hooks/usePlatform";
import { scriptLang } from "../../lib/script";
import type { Evaluation, EvaluationMethod, LeaderboardEntry, RankingPreview, Recommendation } from "../../types/platform";
import { formatDate } from "../studio/formUtils";
import { ModelLogo } from "./ModelName";
import { errorUnit, plainScore } from "./plainScore";
import { platformStyles as s } from "./platformStyles";
import { evaluationLink, formatCost, formatScore, languageSummary, platformLanguageName, statusLabel, taskLabel } from "./platformUtils";
import { bestValueOf, chartScale, isTranscription, itemCount, judgedBy, metricName, rankingMethod, resultLanguage, sameAnswer, type ChartScale } from "./rankings";
import { tagLabel } from "./termNames";

/** The most bars in one chart. */
const MAX_BARS = 10;
const FEW_BARS = 5;

type Row = RankingPreview["rows"][number] & Partial<Pick<LeaderboardEntry, "sample_count" | "avg_cost_usd">>;

const ranked = (evaluation: Evaluation) => (evaluation.can_view_results ? evaluation.top_performing : null);

/** The best AIs that came with the list. An older server sends only the first. */
function previewOf(evaluation: Evaluation): Pick<RankingPreview, "metric_label" | "higher_is_better" | "run_id"> & { rows: Row[] } {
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

/** The task and the language of a test, above its name. */
function TaskLine({ evaluation }: { evaluation: Evaluation }) {
  const { t } = useTranslation();
  const language = resultLanguage(evaluation);
  // A transcription is named by its material, as on its tab, and has one
  // language, whatever else the test records.
  const transcription = isTranscription(evaluation.task);
  const task = transcription ? t(evaluation.task === "ocr" ? "site.find.scanned" : "site.find.recorded") : taskLabel(evaluation.task, evaluation.task_names);
  const words = transcription ? platformLanguageName(language) : languageSummary(evaluation);
  return (
    <p className="sharp-label mb-1.5 text-neutral-500 dark:text-neutral-400">
      {task} · {language ? words : t("site.find.notRecorded")}
    </p>
  );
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
        items ? t("site.find.card.items", { count: items }) : "",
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

const voteCount = (method: EvaluationMethod) => (method === "ai" ? "site.find.card.aiVotes" : "platform.status.votes");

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

/** The skill an AI worked with: the same model can be in a ranking with and without one. */
function WithSkill({ name }: { name?: string | null }) {
  const { t } = useTranslation();
  return name ? <span className="block text-xs/4 font-normal text-neutral-600 dark:text-neutral-400">{t("site.find.card.withSkill", { name })}</span> : null;
}

/** Top performance or Best value of the main ranking, with its result and cost. */
function Pick({ kind, evaluation, pick, metric, costShown }: {
  kind: "top" | "value";
  evaluation: Evaluation;
  pick: Recommendation;
  metric: string;
  costShown: boolean;
}) {
  const { t } = useTranslation();
  const method = rankingMethod(evaluation);
  const Icon = kind === "top" ? Trophy : Wallet;
  const rating = t("platform.find.scoreWithMetric", { metric: metricName(metric), score: formatScore(pick.score, metric) });
  // "Voted best" fits only the Top performance; the Best value shows its own
  // rating and vote count.
  const score = kind === "value" && method !== "script"
    ? { text: pick.sample_count == null ? t("platform.ranking.voteCountMissing") : t(voteCount(method), { count: pick.sample_count }), early: false }
    : plainScore({ method, metric, score: pick.score, votes: pick.sample_count });
  return (
    <div>
      <p className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${kind === "top" ? "text-primary-800 dark:text-primary-200" : "text-saffron-800 dark:text-saffron-200"}`}>
        <Icon size={14} aria-hidden="true" />
        {t(kind === "top" ? "site.find.topPerformance" : "site.find.bestValue")}
      </p>
      <p lang={scriptLang(pick.name)} className="mt-1.5 flex items-start gap-2 text-lg/6 font-semibold text-neutral-950 dark:text-neutral-50">
        <ModelLogo name={pick.name} modelId={pick.model_id} method={method} className="mt-0.5" />
        <span className="min-w-0 break-words">{pick.name}</span>
      </p>
      {pick.skill_name && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{t("site.find.card.withSkill", { name: pick.skill_name })}</p>}
      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-neutral-700 dark:text-neutral-300">
        <span>{method === "script" ? score.text : `${rating} · ${score.text}`}</span>
        {kind === "top" && <Unsettled evaluation={evaluation} early={score.early} />}
      </p>
      {costShown && pick.avg_cost_usd != null && (
        <p className="text-sm text-neutral-700 dark:text-neutral-300">{t("site.find.card.cost", { cost: formatCost(pick.avg_cost_usd) })}</p>
      )}
    </div>
  );
}

/** The two picks, or why there is no Best value. */
function Picks({ evaluation, top, metric, costShown, stacked }: {
  evaluation: Evaluation;
  top: Recommendation;
  metric: string;
  costShown: boolean;
  stacked: boolean;
}) {
  const { t } = useTranslation();
  const value = costShown ? bestValueOf(evaluation) : null;
  const same = Boolean(value && sameAnswer(top, value));
  const reason = !costShown
    ? "site.find.card.noValueCost"
    : rankingMethod(evaluation) === "script" ? "site.find.card.noValueScript" : "site.find.card.noValueRule";
  return (
    <div className={`grid gap-4 ${value && !same ? `sm:grid-cols-2 sm:gap-8 ${stacked ? "lg:grid-cols-1 lg:gap-4" : ""}` : "sm:gap-2"}`}>
      <Pick kind="top" evaluation={evaluation} pick={top} metric={metric} costShown={costShown} />
      {value && !same ? <Pick kind="value" evaluation={evaluation} pick={value} metric={metric} costShown={costShown} />
        : same ? (
          <p className="flex items-center gap-1.5 text-sm font-medium text-saffron-800 dark:text-saffron-200">
            <Wallet size={14} aria-hidden="true" />
            {t("site.find.card.alsoValue")}
          </p>
        ) : <p className="text-sm text-neutral-600 dark:text-neutral-400">{t(reason)}</p>}
    </div>
  );
}

/** The best AI in the strong blue, so it stands out where a shorter bar is better. */
const barColor = (index: number) => (index === 0 ? "bg-primary-600 dark:bg-primary-300" : "bg-primary-400 dark:bg-primary-500");

/** What is behind one bar, for a mouse. The full results hold the same
 *  numbers in a table, for everyone. */
function BarDetails({ row, method, costShown }: { row: Row; method: EvaluationMethod; costShown: boolean }) {
  const { t } = useTranslation();
  const lines = [
    row.sample_count == null ? ""
      : t(method === "script" ? "site.find.card.items" : voteCount(method), { count: row.sample_count }),
    costShown && row.avg_cost_usd != null ? t("site.find.card.cost", { cost: formatCost(row.avg_cost_usd) }) : "",
  ].filter(Boolean);
  if (!lines.length) return null;
  return (
    <span aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-2 z-20 w-max max-w-56 -translate-x-1/2 border border-neutral-300 bg-white px-3 py-2 text-left text-xs leading-5 text-neutral-800 opacity-0 shadow-lg transition-opacity group-hover/bar:opacity-100 max-lg:hidden dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100">
      {lines.map((line) => <span key={line} className="block">{line}</span>)}
    </span>
  );
}

/**
 * The ranking as bars, best first: lying bars with a line for each AI on
 * phones and tablets, where names need the width, and upright bars from 1024 px.
 */
function BarChart({ rows, waiting, scale, method, costShown, label }: {
  rows: Row[];
  /** Bars still on their way: their places are kept, so nothing jumps. */
  waiting: number;
  scale: ChartScale;
  method: EvaluationMethod;
  costShown: boolean;
  label: string;
}) {
  return (
    <ol aria-label={label} className="flex flex-col gap-y-2.5 lg:flex-row lg:gap-y-0">
      {rows.map((row, index) => {
        const length = scale.length(row.score);
        return (
          <li key={`${row.configuration_id ?? row.model_id}-${row.rank}-${row.name}`}
            className="group/bar relative grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:flex lg:max-w-32 lg:flex-1 lg:flex-col lg:items-stretch">
            <span lang={scriptLang(row.name)} className="flex min-w-0 items-start gap-2 text-sm/5 text-neutral-900 lg:order-2 lg:flex-col lg:items-center lg:gap-1.5 lg:px-1.5 lg:pt-2.5 lg:text-center lg:text-xs/4 dark:text-neutral-100">
              <ModelLogo name={row.name} modelId={row.model_id} method={method} />
              <span className={`min-w-0 max-w-full [overflow-wrap:anywhere] ${index === 0 ? "font-semibold" : ""}`}>
                <span>{row.name}</span>
                <WithSkill name={row.skill_name} />
              </span>
            </span>
            <span className="flex h-7 items-center gap-2 border-l border-neutral-300 lg:h-52 lg:flex-col-reverse lg:gap-1 lg:border-b lg:border-l-0 dark:border-neutral-600"
              style={{ "--length": (length ?? 0) / 100 } as CSSProperties}>
              {length !== null && <span aria-hidden="true"
                className={`h-4 min-w-0.5 w-[calc((100%_-_4rem)*var(--length))] lg:h-[calc((100%_-_1.75rem)*var(--length))] lg:min-h-0.5 lg:w-10 lg:min-w-0 ${barColor(index)}`} />}
              <span className={`text-sm tabular-nums text-neutral-900 dark:text-neutral-100 ${index === 0 ? "font-semibold" : ""}`}>{scale.text(row.score)}</span>
            </span>
            <BarDetails row={row} method={method} costShown={costShown} />
          </li>
        );
      })}
      {Array.from({ length: waiting }, (_, index) => (
        <li key={index} aria-hidden="true" className="h-7 animate-pulse bg-neutral-100 lg:mx-3 lg:h-52 lg:max-w-26 lg:flex-1 dark:bg-neutral-800" />
      ))}
    </ol>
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
  const top = ranked(evaluation);
  if (!top) return null;
  // The list's first three stand in until the whole ranking is here, and
  // stay if it cannot be loaded.
  const board = full.data?.rows.length ? full.data : preview;
  const rows: Row[] = [...board.rows].sort((a, b) => a.rank - b.rank).slice(0, MAX_BARS);
  const total = full.data?.rows.length || (evaluation.result_summary?.entry_count ?? rows.length);
  const scale = chartScale(rows.map((row) => row.score), board.metric_label, board.higher_is_better);
  const costShown = !evaluation.cost_note && !full.data?.cost_note && full.data?.candidate_cost_complete !== false;
  const titleId = `ranking-${evaluation.id}`;
  // A chart of few bars stands beside the picks on a wide screen, not under them.
  const beside = total <= FEW_BARS;
  return (
    <article aria-labelledby={titleId} className={`${s.card} p-4 sm:p-6 ${beside ? "lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-[1fr_auto] lg:gap-x-8" : ""}`}>
      <div>
        <TaskLine evaluation={evaluation} />
        <h3 id={titleId} lang={scriptLang(evaluation.name)} className="break-words text-lg font-semibold leading-snug text-neutral-950 dark:text-neutral-50">
          {evaluation.name}
        </h3>
        {/* The picks come before who graded, so a phone's first screen shows the best AI. */}
        <div className="my-3 border-y border-neutral-200 py-3 sm:my-4 sm:py-4 dark:border-neutral-700">
          <Picks evaluation={evaluation} top={top} metric={board.metric_label} costShown={costShown} stacked={beside} />
        </div>
        <Evidence evaluation={evaluation} />
        <Tags evaluation={evaluation} />
      </div>
      <div className={`mt-5 border-t border-neutral-200 pt-4 dark:border-neutral-700 ${beside ? "lg:row-span-2 lg:mt-0 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0" : ""}`}>
        <p className="mb-4 text-xs leading-5 text-neutral-600 dark:text-neutral-400">
          <span className="block text-sm font-semibold text-neutral-900 dark:text-neutral-100">{scale.metric}</span>
          {scale.note}
          {!full.isPending && total > rows.length && <span className="block">{t("site.find.chart.best", { shown: rows.length, total })}</span>}
        </p>
        <BarChart rows={rows} waiting={full.isPending ? Math.max(0, Math.min(MAX_BARS, total) - rows.length) : 0}
          scale={scale} method={method} costShown={costShown} label={t("site.find.chart.label", { name: evaluation.name })} />
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-2 self-end">
        <Link to={resultsLink(evaluation)} className={s.secondaryButton}>
          {t("site.find.fullResults")}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
        <Link to={whatWorks} className={s.textButton}>{t("site.find.seeWhatWorks")}</Link>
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
  const early = Boolean(top && plainScore({ method, metric: metric_label, score: top.score, votes: top.sample_count }).early);
  const open = evaluation.result_summary?.method === method && evaluation.result_summary.status !== "completed";
  const titleId = `evaluation-${evaluation.id}`;
  return (
    <article aria-labelledby={titleId}
      className="group relative flex flex-col p-4 transition-colors focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary-500 hover:bg-neutral-50 sm:p-5 dark:hover:bg-neutral-800">
      <TaskLine evaluation={evaluation} />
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
            {scale.metric} · {t(higher_is_better ? "platform.ranking.higherIsBetter" : "platform.ranking.lowerIsBetter")}
          </p>
          <ol className="space-y-2">
            {rows.map((row, index) => (
              <li key={`${row.configuration_id ?? row.model_id}-${row.rank}-${row.name}`}
                className={`grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-start gap-x-2 text-sm/5 text-neutral-900 dark:text-neutral-100 ${index === 0 ? "font-semibold" : ""}`}>
                <ModelLogo name={row.name} modelId={row.model_id} method={method} />
                <span lang={scriptLang(row.name)} className="min-w-0 break-words">
                  <span>{row.name}</span>
                  <WithSkill name={row.skill_name} />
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
