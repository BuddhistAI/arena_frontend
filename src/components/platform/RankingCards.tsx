import type { ReactNode } from "react";
import type { TFunction } from "i18next";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Info, Trophy, Wallet, type LucideIcon } from "lucide-react";
import { usePlatformLeaderboard } from "../../hooks/usePlatform";
import { scriptLang } from "../../lib/script";
import { runOf, type TaskRanking } from "../../hooks/useTaskRankings";
import type { ReferenceMode } from "../../types/contributions";
import type { Evaluation, EvaluationMethod, PlatformLeaderboard, Recommendation } from "../../types/platform";
import { coversOf, dateOf, datesOf, inSentences, isOpen, resultsLink, summaryOf, taskAndLanguage, whoGraded, whatIsTested } from "./aboutTests";
import { ModelLogo, ShortName } from "./ModelName";
import { errorUnit, votesOf } from "./plainScore";
import { QueryState } from "./PlatformUI";
import { platformStyles as s } from "./platformStyles";
import { formatCost, sentenceGap, statusLabel } from "./platformUtils";
import { RankingChart, WithSkill, type RankingRow } from "./RankingChart";
import { WINS, bestValueOf, chartScale, itemCount, judgedBy, rankingMethod, sameAnswer, type ChartScale } from "./rankings";
import { boardOf, boardScale, drawnRows, traditionsOf, valueIn, type Board } from "./taskRanking";
import { tagLabel } from "./termNames";

const ranked = (evaluation: Evaluation) => (evaluation.can_view_results ? evaluation.top_performing : null);

/** The best AIs that came with the list. An older server sends only the first. */
function previewOf(evaluation: Evaluation): Pick<PlatformLeaderboard, "metric_label" | "higher_is_better"> & { rows: RankingRow[] } {
  const method = rankingMethod(evaluation);
  if (evaluation.ranking_preview?.method === method && evaluation.ranking_preview.rows.length) return evaluation.ranking_preview;
  const top = evaluation.top_performing;
  const metric = top?.metric_label ?? "";
  return { metric_label: metric, higher_is_better: !errorUnit(metric), rows: top ? [{ ...top, rank: 1 }] : [] };
}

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
export function Unsettled({ evaluation, early }: { evaluation: Evaluation; early: boolean }) {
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

/** Under a few bars of a ranking: what the numbers are and do not say, how far
 *  the best is ahead, who graded, and when. */
export function ScoreNotes({ tests, scale, rows, reference }: { tests: Evaluation[]; scale: ChartScale; rows: RankingRow[]; reference?: ReferenceMode | null }) {
  const { t } = useTranslation();
  const [first, second] = rows;
  return (
    <>
      <p className="font-medium text-neutral-900 dark:text-neutral-100">
        {[scale.metric, scale.higherIsBetter ? "" : t("platform.ranking.lowerIsBetter")].filter(Boolean).join(" · ")}
      </p>
      {scale.caution && <p>{scale.caution}</p>}
      {/* Equal results stand in the same color: none of them is number 2. */}
      {second && scale.text(first.score) !== scale.text(second.score) && <p>{scale.lead(first.score, second.score)}</p>}
      <p>{tests.length > 1 ? [...new Set(tests.map((test) => t(judgedBy(test)))), datesOf(tests, t)].join(" · ") : inSentences(whoGraded(tests[0], t, { reference }), datesOf(tests, t))}</p>
    </>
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
function PickedName({ method, pick }: { method: EvaluationMethod; pick: Pick<Recommendation, "name" | "model_id" | "skill_name"> }) {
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

const SMALL = "text-xs leading-5 text-neutral-600 dark:text-neutral-400";
const costOf = (pick: Pick<RankingRow, "avg_cost_usd">, shown: boolean, t: TFunction) =>
  shown && pick.avg_cost_usd != null ? t("site.find.card.cost", { cost: formatCost(pick.avg_cost_usd) }) : "";

/** The best AI of a ranking, or all that share the first place: its number in
 *  words, how far it is ahead, and what the number does not say. */
export function BestAI({ method, board, listed, costShown, marks, cautionClass = "mt-1" }: {
  method: EvaluationMethod;
  /** Null while the results are loading. */
  board: Board | null;
  /** The best AI that came with the list, until then. */
  listed?: Recommendation | null;
  costShown: boolean;
  /** Why the ranking can still change. */
  marks?: ReactNode;
  cautionClass?: string;
}) {
  const { t } = useTranslation();
  const rows = board ? drawnRows(board) : [];
  const scale = board && boardScale(board);
  const [first, second] = rows;
  const picks: Pick<RankingRow, "name" | "model_id" | "skill_name" | "sample_count" | "avg_cost_usd">[] =
    !scale ? (listed ? [listed] : []) : rows.filter((row) => scale.text(row.score) === scale.text(first.score));
  const [best] = picks;
  if (!best) return null;
  const alone = picks.length === 1;
  const only = Boolean(first) && !second;
  return (
    <>
      <div className="space-y-1">
        {picks.slice(0, SHARED).map((pick) => <PickedName key={`${pick.model_id} ${pick.name} ${pick.skill_name ?? ""}`} method={method} pick={pick} />)}
      </div>
      {picks.length > SHARED && <p className={LINE}>{t("site.find.best.more", { count: picks.length - SHARED })}</p>}
      <div className={`${LINE} flex flex-wrap items-center gap-x-2`}>
        <span>{[
          // The rating of one AI alone has no meaning.
          !scale || (only && /elo/i.test(scale.metric)) ? "" : scale.headline(first.score),
          !scale ? "" : only ? t("site.find.best.one") : alone ? scale.lead(first.score, second.score) : t("site.find.best.same"),
          ...(alone ? [votesOf(method, best.sample_count).text, costOf(best, costShown, t)] : []),
        ].filter(Boolean).join(" · ")}</span>
        {marks}
      </div>
      {board && <Caution board={board} className={cautionClass} />}
    </>
  );
}
/** What the number of the best AI does not say. */
function Caution({ board, className }: { board: Board; className: string }) {
  const { t } = useTranslation();
  const scale = boardScale(board);
  if (!scale.caution || board.rows.length < 2) return null;
  return (
    <p className={`${className} ${SMALL}`}>
      {inSentences(scale.metric === WINS || scale.higherIsBetter ? "" : `${t("platform.ranking.lowerIsBetter")}.`, scale.caution)}
    </p>
  );
}
/** How many AIs that share the first place are named. */
const SHARED = 3;

/** The Best value, when it is not the best AI. */
export function ValueAI({ method, value, best, scale, costShown }: {
  method: EvaluationMethod;
  value: Recommendation;
  best: RankingRow;
  scale: ChartScale | null;
  costShown: boolean;
}) {
  const { t } = useTranslation();
  return (
    <>
      <PickedName method={method} pick={value} />
      <p className={LINE}>{[scale && (scale.below(value.score, best.score) || t("site.find.best.sameValue")), votesOf(method, value.sample_count).text, costOf(value, costShown, t)].filter(Boolean).join(" · ")}</p>
      <p className={`mt-0.5 ${SMALL}`}>{t("site.find.card.valueRule")}</p>
    </>
  );
}

export function AlsoBestValue() {
  const { t } = useTranslation();
  return (
    <p className={`mt-1 flex items-center gap-1.5 text-sm font-medium ${VALUE}`}>
      <Wallet size={14} aria-hidden="true" />
      {t("site.find.card.alsoValue")}
    </p>
  );
}

/** The ranking that leads a kind of work: its picks, and every AI as a bar. */
export function MainRanking({ ranking: { tests, board, recounted, costsConfirmed, reference, error, retry }, whatWorks, titled }: {
  ranking: TaskRanking;
  /** The title of the page already says the kind of work. */
  titled: boolean;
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
  const [first] = board ? drawnRows(board) : [];
  // The whole ranking can be newer than the list: then its best AI counts,
  // and the list's Best value may be out of date.
  const newer = Boolean(first) && !sameAnswer(first, listed);
  const own = board && single ? valueIn(main, board, method, { costsConfirmed, outdated: newer }) : null;
  const value = own?.value ?? null;
  const noValue = own?.noValue ?? (!board ? "" : tests.some(bestValueOf) ? "Tests" : !costsConfirmed ? "Cost" : method === "script" ? "Script" : "Rule");
  const same = Boolean(first && value && sameAnswer(first, value));
  const early = (first ? votesOf(method, first.sample_count).early : single && votesOf(method, listed.sample_count).early)
    || (!single && tests.some((test) => votesOf(method, test.top_performing?.sample_count).early));
  const scale = board && boardScale(board);
  const [task, language] = taskAndLanguage(main, t);
  const compared = summaryOf(main)?.entry_count ?? 0;
  // How an average is made, in sentences.
  const averageHow = inSentences(
    new Set(tests.flatMap(traditionsOf)).size > 1 ? t("site.find.card.traditions") : "",
    t("site.find.card.averageHow", { count: board?.rows.length }),
    recounted ? t("site.find.card.recounted") : "",
  );
  const tested = whatIsTested(main, t, i18n.languages);
  const titleId = `ranking-${main.id}`;
  return (
    <article aria-labelledby={titleId} className={`${s.card} p-4 sm:p-6`}>
      <h3 id={single ? undefined : titleId} className={titled ? "sr-only" : "font-display text-xl/7 font-bold text-neutral-950 [&:lang(bo)]:leading-9 dark:text-neutral-50"}>{task}</h3>
      <p className="mt-0.5 max-w-3xl break-words text-sm text-neutral-700 lg:text-base/7 dark:text-neutral-300">
        {single ? tested : [...coversOf(tests, i18n.languages), language].join(" · ")}
        {single && <span className="max-lg:hidden">{sentenceGap(tested)}{whoGraded(main, t, { reference })}</span>}
      </p>
      {/* On a phone, what does not need to stand above the bars comes after them. */}
      <div className={`mt-3 grid gap-x-6 gap-y-4 lg:gap-y-5 ${value && !same ? "lg:grid-cols-2" : single ? "" : "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"}`}>
        {single && (
          <div className={`min-w-0 max-lg:order-last lg:col-span-full lg:-mt-2 ${SMALL}`}>
            <p className="mb-1 text-sm lg:hidden">{whoGraded(main, t, { reference })}</p>
            <p className="break-words"><span id={titleId} lang={scriptLang(main.name)} className="font-medium text-neutral-900 dark:text-neutral-100">{main.name}</span>
              {[dateOf(main, t), compared ? t("platform.find.compared", { count: compared }) : ""].map((part) => part && ` · ${part}`)}</p>
          </div>
        )}
        {(board || single) && <Part label={t("site.find.topPerformance")} icon={Trophy} tone={TOP}>
          <BestAI method={method} board={board} listed={single ? listed : null} costShown={costShown}
            cautionClass="mt-1 max-lg:hidden" marks={<Unsettled evaluation={tests.find(isOpen) ?? main} early={early} />} />
          {same && <AlsoBestValue />}
        </Part>}
        {value && !same && (
          <Part label={t("site.find.bestValue")} icon={Wallet} tone={VALUE} className={BESIDE}>
            <ValueAI method={method} value={value} best={first} scale={scale} costShown={costShown} />
          </Part>
        )}
        {!single && board && <Part label={t("site.find.aboutScore")} icon={Info} tone="text-neutral-600 dark:text-neutral-400" className={BESIDE}>
          <p className={SMALL}>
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
        </Part>}
        {noValue && <p className={`max-lg:order-last lg:col-span-full lg:-mt-3 ${SMALL}`}>{t(`site.find.card.noValue${noValue}`)}</p>}
        <div className="min-w-0 lg:col-span-full">
          {error ? <QueryState loading={false} error={error} onRetry={retry} /> : (
            <RankingChart name={single ? main.name : task} board={board} total={single || !board ? Math.max(board?.rows.length ?? 1, compared) : board.rows.length}
              method={method} costShown={costShown} value={value} />
          )}
          {board && <Caution board={board} className="mt-2 lg:hidden" />}
          {!single && board && <p className={`mt-2 max-w-3xl ${SMALL}`}>{averageHow}</p>}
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
