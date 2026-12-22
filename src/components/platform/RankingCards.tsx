import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { ArrowRight, Info, Trophy, Wallet, type LucideIcon } from "lucide-react";
import { usePlatformLeaderboard } from "../../hooks/usePlatform";
import { scriptLang } from "../../lib/script";
import { runOf, type TaskRanking } from "../../hooks/useTaskRankings";
import type { Evaluation, EvaluationMethod, PlatformLeaderboard, Recommendation } from "../../types/platform";
import { formatDate } from "../studio/formUtils";
import { ModelLogo, ShortName } from "./ModelName";
import { errorUnit, votesOf } from "./plainScore";
import { QueryState } from "./PlatformUI";
import { platformStyles as s } from "./platformStyles";
import { evaluationLink, formatCost, languageSummary, platformLanguageName, sentenceGap, statusLabel, taskLabel, taskNamesEverywhere } from "./platformUtils";
import { RankingChart, WithSkill, type RankingRow } from "./RankingChart";
import { WINS, bestValueOf, chartScale, isTranscription, itemCount, judgedBy, rankingMethod, resultLanguage, sameAnswer, transcriptionKind } from "./rankings";
import { boardOf, boardScale, drawnRows, tagsOf, traditionsOf, type Board } from "./taskRanking";
import { foldName, tagLabel } from "./termNames";

const ranked = (evaluation: Evaluation) => (evaluation.can_view_results ? evaluation.top_performing : null);

/** The best AIs that came with the list. An older server sends only the first. */
function previewOf(evaluation: Evaluation): Pick<PlatformLeaderboard, "metric_label" | "higher_is_better"> & { rows: RankingRow[] } {
  const method = rankingMethod(evaluation);
  if (evaluation.ranking_preview?.method === method && evaluation.ranking_preview.rows.length) return evaluation.ranking_preview;
  const top = evaluation.top_performing;
  const metric = top?.metric_label ?? "";
  return { metric_label: metric, higher_is_better: !errorUnit(metric), rows: top ? [{ ...top, rank: 1 }] : [] };
}

const resultsLink = (evaluation: Evaluation) => {
  const run = runOf(evaluation);
  return evaluationLink("/evaluations", evaluation.id, { method: rankingMethod(evaluation), ...(run ? { run_id: run } : {}) });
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

/** The summary of the results that are shown. */
const summaryOf = (evaluation: Evaluation) =>
  evaluation.result_summary?.method === rankingMethod(evaluation) ? evaluation.result_summary : null;
/** The results can still change: the test is not completed. */
const isOpen = (evaluation: Evaluation) => (summaryOf(evaluation)?.status ?? "completed") !== "completed";
const dateOf = (evaluation: Evaluation, t: TFunction) => {
  const date = summaryOf(evaluation)?.evaluated_at;
  return date ? t("site.find.card.date", { date: formatDate(date) }) : t("site.find.card.noDate");
};

/** Who graded, when, with how many items, and how many AIs; ``shown`` when only the best are listed. */
function Evidence({ evaluation, shown }: { evaluation: Evaluation; shown?: number }) {
  const { t } = useTranslation();
  const summary = summaryOf(evaluation);
  const items = itemCount(evaluation);
  return (
    <p className="text-xs leading-5 text-neutral-600 dark:text-neutral-400">
      {[
        t(judgedBy(evaluation)),
        dateOf(evaluation, t),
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
  const summary = summaryOf(evaluation);
  const open = summary && isOpen(evaluation) ? statusLabel(summary) : "";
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
function PickedName({ method, pick }: { method: EvaluationMethod; pick: Recommendation }) {
  return (
    <>
      <p lang={scriptLang(pick.name)} className="flex items-start gap-2.5 font-display text-2xl/7 font-bold tracking-tight text-neutral-950 lg:text-3xl/9 dark:text-neutral-50">
        <ModelLogo name={pick.name} modelId={pick.model_id} method={method} className="mt-0.5 !size-6 lg:mt-1 lg:!size-7" />
        <span className="min-w-0 [overflow-wrap:anywhere]"><ShortName name={pick.name} modelId={pick.model_id} method={method} /></span>
      </p>
      <WithSkill row={pick} className="mt-1 text-sm" />
    </>
  );
}

/** The ranking that leads a kind of work: its picks, and every AI as a bar. */
export function MainRanking({ ranking: { tests, board, recounted, costsConfirmed, error, retry }, whatWorks }: {
  ranking: TaskRanking;
  /** Where people share how they use AI for this task. */
  whatWorks: string;
}) {
  const { t, i18n } = useTranslation();
  const [main] = tests;
  const single = tests.length === 1;
  const listed = ranked(main);
  if (!listed) return null;
  const method = rankingMethod(main);
  // Answers of different tests have different lengths: their costs are no average.
  const costShown = single && costsConfirmed;
  const [first, second] = board ? drawnRows(board) : [];
  // The whole ranking can be newer than the list: then its best AI counts,
  // and the list's Best value may be out of date.
  const newer = Boolean(first) && !sameAnswer(first, listed);
  // The best AI of one test is known before all its results are here.
  const top: Recommendation | null = !first ? (single ? listed : null) : { ...listed, ...first };
  const picked = costShown && !newer ? bestValueOf(main) : null;
  const value = picked && { ...picked, ...board?.rows.find((row) => sameAnswer(row, picked)) };
  const same = Boolean(top && value && sameAnswer(top, value));
  const noValue = !board || value ? "" : !single && tests.some(bestValueOf) ? "Tests"
    : !costsConfirmed ? "Cost" : method === "script" ? "Script" : newer ? "" : "Rule";
  const votes = votesOf(method, top?.sample_count);
  const scale = board && boardScale(board);
  const cost = (pick: Recommendation) => (costShown && pick.avg_cost_usd != null ? t("site.find.card.cost", { cost: formatCost(pick.avg_cost_usd) }) : "");
  const [task, language] = taskAndLanguage(main, t);
  // What the ranking covers: it is not about all of Buddhism. A tag can also repeat the task.
  const taskNames = taskNamesEverywhere(main.task, i18n.languages).map(foldName);
  const covers = [...new Set(tagsOf(tests).filter(({ tag }) => !taskNames.includes(foldName(tag)))
    .map(({ tag, names }) => tagLabel(tag, names)))].slice(0, 6);
  const compared = summaryOf(main)?.entry_count ?? 0;
  // How an average is made, in sentences.
  const averageHow = [
    new Set(tests.flatMap(traditionsOf)).size > 1 ? t("site.find.card.traditions") : "",
    t("site.find.card.averageHow", { count: board?.rows.length }),
    recounted ? t("site.find.card.recounted") : "",
  ].filter(Boolean).reduce((text, sentence) => `${text}${sentenceGap(text)}${sentence}`);
  const titleId = `ranking-${main.id}`;
  return (
    <article aria-labelledby={titleId} className={`${s.card} p-4 sm:p-6`}>
      <h3 className="font-display text-xl/7 font-bold text-neutral-950 lg:flex lg:flex-wrap lg:items-baseline lg:gap-x-3 [&:lang(bo)]:leading-9 dark:text-neutral-50">
        <span id={single ? undefined : titleId}>{task}</span>{" "}
        <span className="block break-words font-sans text-sm font-normal text-neutral-600 dark:text-neutral-400">
          {[...covers, language].join(" · ")}
        </span>
      </h3>
      <div className={`mt-4 grid gap-x-6 gap-y-5 lg:gap-y-6 ${value && !same ? "lg:grid-cols-3" : "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"}`}>
        {(top || !error) && <Part label={t("site.find.topPerformance")} icon={Trophy} tone={TOP}>
          {top && <>
            <PickedName method={method} pick={top} />
            <p className={`${LINE} flex flex-wrap items-center gap-x-2`}>
              <span>{[scale && second && scale.lead(first.score, second.score), votes.text, cost(top)].filter(Boolean).join(" · ")}</span>
              <Unsettled evaluation={tests.find(isOpen) ?? main} early={votes.early || (!single && tests.some((test) => votesOf(method, test.top_performing?.sample_count).early))} />
            </p>
          </>}
          {same && (
            <p className={`mt-1 flex items-center gap-1.5 text-sm font-medium ${VALUE}`}>
              <Wallet size={14} aria-hidden="true" />
              {t("site.find.card.alsoValue")}
            </p>
          )}
        </Part>}
        {value && !same && (
          <Part label={t("site.find.bestValue")} icon={Wallet} tone={VALUE} className={BESIDE}>
            <PickedName method={method} pick={value} />
            <p className={LINE}>{[scale?.below(value.score, first.score), votesOf(method, value.sample_count).text, cost(value)].filter(Boolean).join(" · ")}</p>
            <p className="mt-0.5 text-xs leading-5 text-neutral-600 dark:text-neutral-400">{t("site.find.card.valueRule")}</p>
          </Part>
        )}
        {(single || board) && <Part label={t(single ? "site.find.aboutTest" : "site.find.aboutScore")} icon={Info} tone="text-neutral-600 dark:text-neutral-400" className={BESIDE}>
          {single ? <>
            <p id={titleId} lang={scriptLang(main.name)} className="break-words text-sm font-medium text-neutral-900 dark:text-neutral-100">{main.name}</p>
            <Evidence evaluation={main} />
          </> : <>
            <p className="text-xs leading-5 text-neutral-600 dark:text-neutral-400">
              {[...new Set(tests.map((test) => t(judgedBy(test)))), t("site.find.card.average", { count: tests.length })].join(" · ")}
            </p>
            <ul className="my-1 text-sm">
              {tests.map((test) => (
                <li key={test.id}>
                  <Link to={resultsLink(test)} lang={scriptLang(test.name)} className="inline-block break-words py-0.5 font-medium text-primary-700 underline underline-offset-2 dark:text-primary-300">{test.name}</Link>{" "}
                  <span className="text-xs text-neutral-600 dark:text-neutral-400">{dateOf(test, t)}</span>
                </li>
              ))}
            </ul>
          </>}
          {noValue && <p className="text-xs leading-5 text-neutral-600 dark:text-neutral-400">{t(`site.find.card.noValue${noValue}`)}</p>}
        </Part>}
        <div className="min-w-0 lg:col-span-full">
          {error ? <QueryState loading={false} error={error} onRetry={retry} /> : (
            <RankingChart name={single ? main.name : task} board={board} total={single || !board ? Math.max(board?.rows.length ?? 1, compared) : board.rows.length}
              method={method} costShown={costShown} value={value} />
          )}
          {!single && board && <p className="mt-2 max-w-3xl text-xs leading-5 text-neutral-600 dark:text-neutral-400">{averageHow}</p>}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1">
        {single && <Link to={resultsLink(main)} className={s.secondaryButton}>
          {t("site.find.fullResults")}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>}
        <Link to={whatWorks} className={`${s.textButton} !px-0`}>{t("site.find.learnOthers")}</Link>
      </div>
    </article>
  );
}

/** One test as a small ranking: its best three AIs. The whole card opens the
 *  full results, with the questions, the method and the Best value rule. */
export function RankingCard({ evaluation, part }: {
  evaluation: Evaluation;
  /** It is in the average of a large ranking, or left out of a ranking because its AI judge had no correct answers. */
  part?: "counts" | "noAnswers";
}) {
  const { t } = useTranslation();
  const method = rankingMethod(evaluation);
  const top = ranked(evaluation);
  const preview = previewOf(evaluation);
  // What an Elo rating means depends on all the AIs of the test: the names
  // come with the list, their numbers with the whole ranking.
  const elo = /elo/i.test(preview.metric_label);
  const full = usePlatformLeaderboard(evaluation.id, method, Boolean(top) && elo, runOf(evaluation));
  const board: Board = elo && !full.data?.rows.length
    ? { metric: WINS, higherIsBetter: true, margin: null, rows: preview.rows.map((row) => ({ ...row, score: NaN })) }
    : boardOf(full.data?.rows.length ? full.data : preview, evaluation);
  // Numbers only: bars of three AIs beside those of another test would look like one scale.
  const rows = top ? drawnRows(board).slice(0, 3) : [];
  const scale = chartScale(rows.map((row) => row.score), board.metric, board.higherIsBetter);
  const value = bestValueOf(evaluation);
  const same = Boolean(top && value && sameAnswer(top, value));
  const early = Boolean(top && votesOf(method, top.sample_count).early);
  const open = isOpen(evaluation);
  // An AI judge can have had the correct answers in one run, whatever the test is set to.
  const role = part === "noAnswers" && full.data?.reference_mode === "reference" ? undefined : part;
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
                  <span><ShortName name={row.name} modelId={row.model_id} method={method} /></span>
                  <WithSkill row={row} />
                </span>
                <span className="tabular-nums">{full.isLoading ? "…" : scale.text(row.score)}</span>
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
                  <span lang={scriptLang(value.name)} className="min-w-0 break-words text-neutral-800 dark:text-neutral-200">
                    <ShortName name={value.name} modelId={value.model_id} method={method} />
                  </span>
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
      {role && <p className={`mt-3 text-xs ${role === "counts" ? "font-medium text-primary-800 dark:text-primary-200" : "leading-5 text-neutral-700 dark:text-neutral-300"}`}>
        {t(`site.find.card.${role}`, { task: taskAndLanguage(evaluation, t)[0] })}
      </p>}
      <div className="mt-auto flex items-end justify-between gap-3 pt-3">
        <Evidence evaluation={evaluation} shown={rows.length} />
        <ArrowRight size={15} aria-hidden="true"
          className="mb-0.5 shrink-0 text-primary-600 transition-transform group-hover:translate-x-0.5 dark:text-primary-300" />
      </div>
    </article>
  );
}
