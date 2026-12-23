import type { ReactNode } from "react";
import type { TFunction } from "i18next";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { usePlatformLeaderboard } from "../../hooks/usePlatform";
import { scriptLang } from "../../lib/script";
import { runOf, type TaskRanking } from "../../hooks/useTaskRankings";
import type { Evaluation, EvaluationMethod, PlatformLeaderboard, Recommendation } from "../../types/platform";
import { coversOf, dateOf, datesOf, isOpen, itemKind, resultsLink, summaryOf, taskAndLanguage, testFacts } from "./aboutTests";
import { InfoTip } from "../ui/InfoTip";
import { ModelLogo, ShortName } from "./ModelName";
import { errorUnit, votesOf } from "./plainScore";
import { QueryState } from "./PlatformUI";
import { platformStyles as s } from "./platformStyles";
import { formatCost, statusLabel } from "./platformUtils";
import { RankingChart, WithSkill, type RankingRow } from "./RankingChart";
import { WINS, bestValueOf, chartScale, judgedBy, rankingMethod, sameAnswer, type ChartScale } from "./rankings";
import { MAX_BARS, aboutNumbers, boardOf, boardScale, costsMissing, drawnRows, efficientIn, noPickKey, traditionsOf, type Board } from "./taskRanking";

const ranked = (evaluation: Evaluation) => (evaluation.can_view_results ? evaluation.top_performing : null);

/** The best AIs that came with the list. An older server sends only the first. */
function previewOf(evaluation: Evaluation): Pick<PlatformLeaderboard, "metric_label" | "higher_is_better"> & { rows: RankingRow[] } {
  const method = rankingMethod(evaluation);
  if (evaluation.ranking_preview?.method === method && evaluation.ranking_preview.rows.length) return evaluation.ranking_preview;
  const top = evaluation.top_performing;
  const metric = top?.metric_label ?? "";
  return { metric_label: metric, higher_is_better: !errorUnit(metric), rows: top ? [{ ...top, rank: 1 }] : [] };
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

const LINE = "mt-1.5 text-sm text-neutral-600 dark:text-neutral-400";

const Sentences = ({ of }: { of: string[] }) =>
  <>{of.filter(Boolean).map((text) => <span key={text} className="block not-first:mt-1.5">{text}</span>)}</>;

/** The (i) beside the title of a ranking: what was tested, who graded, and
 *  when; for several tests, how their average is made. */
export function AboutRanking({ title, ranking: { tests, board, recounted }, numbers = false }: {
  title: string;
  ranking: TaskRanking;
  /** Nothing else here says what the numbers mean. */
  numbers?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [main] = tests;
  const single = tests.length === 1;
  const what = single ? testFacts(main, t, i18n.languages) : [taskAndLanguage(main, t)[1], ...coversOf(tests, i18n.languages)];
  const scale = numbers && board ? boardScale(board) : null;
  return (
    <InfoTip about={title}>
      <Sentences of={[
        what.join(" · "),
        [...new Set(tests.map((test) => t(judgedBy(test)))), datesOf(tests, t)].join(" · "),
        !single && new Set(tests.flatMap(traditionsOf)).size > 1 ? t("site.find.card.traditions") : "",
        !single && board ? t("site.find.card.averageHow", { count: board.rows.length }) : "",
        recounted ? t("site.find.card.recounted") : "",
        scale?.best ?? "",
        scale?.chance ? `${scale.chance}${t("site.find.about.end")}` : "",
      ]} />
    </InfoTip>
  );
}

/** One of the picks above the chart: its label with an (i), and what stands under it. */
function PickPart({ label, info, className = "", children }: { label: string; info: string[]; className?: string; children: ReactNode }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <div className="mb-1 text-xs uppercase tracking-widest text-neutral-600 dark:text-neutral-400">
        <span>{label}</span>{info.length > 0 && <InfoTip about={label} className="!-ml-2.5"><Sentences of={info} /></InfoTip>}
      </div>
      {children}
    </div>
  );
}

/** The two picks of a ranking, side by side: the best AI and the most efficient one. */
export function Picks({ board, reason, best, efficient }: {
  /** Null while the results are loading. */
  board: Board | null;
  /** Why no efficient AI can be named. */
  reason: string;
  best: ReactNode;
  efficient: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
      <PickPart label={t("site.find.topPerformance")} info={board ? aboutNumbers(board, t) : []}>{best}</PickPart>
      <PickPart label={t("site.find.bestValue")} className="sm:border-l sm:border-neutral-200 sm:pl-8 dark:sm:border-neutral-700"
        info={[t("site.find.best.how.value"), reason === "Rule" ? t("site.find.best.rule") : ""]}>{efficient}</PickPart>
    </div>
  );
}

/** The name of a picked AI, large, with its logo and its skill. */
function PickedName({ method, pick }: { method: EvaluationMethod; pick: Pick<Recommendation, "name" | "model_id" | "skill_name"> }) {
  return (
    <>
      <p lang={scriptLang(pick.name)} className="flex items-start gap-2.5 font-display text-2xl/7 font-semibold tracking-tight text-neutral-950 lg:text-3xl/9 dark:text-neutral-50">
        <ModelLogo name={pick.name} modelId={pick.model_id} method={method} className="mt-0.5 !size-6 lg:mt-1 lg:!size-7" />
        <span className="min-w-0 [overflow-wrap:anywhere]"><ShortName name={pick.name} modelId={pick.model_id} method={method} /></span>
      </p>
      <WithSkill row={pick} className="mt-1 text-sm" />
    </>
  );
}

const costOf = (pick: Pick<RankingRow, "avg_cost_usd">, shown: boolean, t: TFunction) =>
  shown && pick.avg_cost_usd != null ? t("site.find.card.cost", { cost: formatCost(pick.avg_cost_usd) }) : "";

/** The best AI of a ranking, or all that share the first place, with one line:
 *  its number, and how far it is ahead. */
export function BestAI({ method, board, listed, costShown, marks }: {
  method: EvaluationMethod;
  /** Null while the results are loading. */
  board: Board | null;
  /** The best AI that came with the list, until then. */
  listed?: Recommendation | null;
  costShown: boolean;
  /** Why the ranking can still change. */
  marks?: ReactNode;
}) {
  const { t } = useTranslation();
  const rows = board ? drawnRows(board) : [];
  const scale = board && boardScale(board);
  const [first, second] = rows;
  const picks: Pick<RankingRow, "name" | "model_id" | "skill_name" | "avg_cost_usd">[] =
    !scale ? (listed ? [listed] : []) : rows.filter((row) => scale.text(row.score) === scale.text(first.score));
  const [best] = picks;
  if (!best) return null;
  const alone = picks.length === 1;
  const only = Boolean(first) && !second;
  // The rating of one AI alone has no meaning.
  const score = !scale || (only && /elo/i.test(scale.metric)) ? "" : scale.headline(first.score);
  const place = !scale ? "" : only ? t("site.find.best.one") : alone ? scale.ahead(first.score, second.score) : t("site.find.best.same");
  return (
    <>
      <div className="space-y-1">
        {picks.slice(0, SHARED).map((pick) => <PickedName key={`${pick.model_id} ${pick.name} ${pick.skill_name ?? ""}`} method={method} pick={pick} />)}
      </div>
      {picks.length > SHARED && <p className={LINE}>{t("site.find.best.more", { count: picks.length - SHARED })}</p>}
      <div className={`${LINE} flex flex-wrap items-center gap-x-2`}>
        <span>{[score && place && alone && !only ? t("site.find.best.line", { score, place }) : [score, place].filter(Boolean).join(" · "),
          alone ? costOf(best, costShown, t) : ""].filter(Boolean).join(" · ")}</span>
        {marks}
      </div>
    </>
  );
}

/** How many AIs that share the first place are named. */
const SHARED = 3;

/** The most efficient AI, or that none can be named yet and why. Never one
 *  from costs that are not confirmed. */
export function EfficientAI({ method, value, best, scale, costShown, reason }: {
  method: EvaluationMethod;
  value: Recommendation | null;
  best?: RankingRow;
  scale: ChartScale | null;
  costShown: boolean;
  /** A part of a key; "" when nothing can be said. */
  reason: string;
}) {
  const { t } = useTranslation();
  if (!value || !best) return (
    <div className="max-sm:flex max-sm:flex-wrap max-sm:items-baseline max-sm:gap-x-2">
      <p className="font-display text-base/6 font-semibold text-neutral-500 sm:text-2xl/7 lg:text-3xl/9 dark:text-neutral-400">{t(noPickKey(reason))}</p>
      {costsMissing(reason) && <p className="text-sm text-neutral-600 sm:mt-1.5 dark:text-neutral-400">{t(`site.find.best.why${reason}`)}</p>}
    </div>
  );
  const same = sameAnswer(value, best);
  return (
    <>
      <PickedName method={method} pick={value} />
      <p className={LINE}>{[same ? t("site.find.best.both") : scale && t("site.find.best.line", { score: scale.headline(value.score), place: scale.below(value.score, best.score) || t("site.find.best.sameValue") }), costOf(value, costShown, t)].filter(Boolean).join(" · ")}</p>
    </>
  );
}

/** The ranking that leads a kind of work: its picks, and every AI as a bar. */
export function MainRanking({ ranking, titled }: {
  ranking: TaskRanking;
  /** The title of the page already says the kind of work. */
  titled: boolean;
}) {
  const { tests, board, costsConfirmed, error, retry } = ranking;
  const { t } = useTranslation();
  const [main] = tests;
  const single = tests.length === 1;
  const listed = ranked(main);
  if (!listed) return null;
  const method = rankingMethod(main);
  // Answers of different tests have different lengths: their costs are no average.
  const costShown = single && costsConfirmed;
  const [first] = board ? drawnRows(board) : [];
  const { value, reason } = efficientIn({ tests, board, costsConfirmed });
  const early = (first ? votesOf(method, first.sample_count).early : single && votesOf(method, listed.sample_count).early)
    || (!single && tests.some((test) => votesOf(method, test.top_performing?.sample_count).early));
  const scale = board && boardScale(board);
  const [task] = taskAndLanguage(main, t);
  const total = Math.max(board?.rows.length ?? 1, single ? summaryOf(main)?.entry_count ?? 0 : 0);
  const titleId = `ranking-${main.id}`;
  return (
    <article aria-labelledby={single ? undefined : titleId} aria-label={single ? main.name : undefined} className={`${s.card} p-4 sm:p-6`}>
      {titled ? <h3 id={titleId} className="sr-only">{task}</h3> : (
        <div className="mb-4 flex flex-wrap items-center">
          <h3 id={titleId} className="mr-1 font-display text-xl/7 font-bold text-neutral-950 [&:lang(bo)]:leading-9 dark:text-neutral-50">{task}</h3>
          <AboutRanking title={task} ranking={ranking} />
        </div>
      )}
      <Picks board={board} reason={reason}
        best={<BestAI method={method} board={board} listed={single ? listed : null} costShown={costShown}
          marks={<Unsettled evaluation={tests.find(isOpen) ?? main} early={early} />} />}
        // While results load, nobody knows yet.
        efficient={board && <EfficientAI method={method} value={value} best={first} scale={scale} costShown={costShown} reason={reason} />} />
      <div className="mt-6 min-w-0 sm:mt-10">
        {error ? <QueryState loading={false} error={error} onRetry={retry} /> : (
          <RankingChart name={single ? main.name : task} board={board} total={total} method={method} costShown={costShown} value={value} />
        )}
      </div>
      {!single && total > MAX_BARS && <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-400">{t("site.find.chart.best", { shown: MAX_BARS, total })}</p>}
      {single && <Link to={resultsLink(main)} className={`${s.textButton} mt-4 !px-0`}>
        {total > MAX_BARS ? t("site.find.columns.all", { count: total }) : t("site.find.fullResults")}
        <ArrowRight size={15} aria-hidden="true" />
      </Link>}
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
  // Never from costs that the full ranking does not confirm, or before it is known.
  const unconfirmed = full.data?.candidate_cost_complete === false || Boolean(full.data?.cost_note) || (elo && !full.data);
  // The whole ranking can be newer than the list, with another best AI.
  const outdated = Boolean(top && full.data?.rows.length) && !sameAnswer(full.data!.rows[0], top!);
  const value = unconfirmed || outdated ? null : bestValueOf(evaluation);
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
            {[scale.metric, scale.higherIsBetter ? "" : t("platform.ranking.lowerIsBetter")].filter(Boolean).join(" · ")}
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
              {value && <span className="font-semibold">{t("site.find.bestValue")}</span>}
              {value && (same ? <span className="text-neutral-800 dark:text-neutral-200">{t("site.find.best.both")}</span> : <>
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
      {role && (
        // Above the link that covers the card, so that the (i) can be opened.
        <div className="relative z-10 mt-2 flex flex-wrap items-center self-start text-xs font-medium text-neutral-700 dark:text-neutral-300">
          {t(`site.find.card.${role}`)}
          {role === "noAnswers" && <InfoTip about={t("site.find.card.noAnswers")}>{t(`site.find.about.help.no${itemKind(evaluation.task) === "translation" ? "Translation" : ""}`)}</InfoTip>}
        </div>
      )}
      <div className="mt-auto flex items-end justify-between gap-3 pt-3">
        <p className="text-xs leading-5 text-neutral-600 dark:text-neutral-400">{t(judgedBy(evaluation))} · {dateOf(evaluation, t)}</p>
        <ArrowRight size={15} aria-hidden="true"
          className="mb-0.5 shrink-0 text-primary-600 transition-transform group-hover:translate-x-0.5 dark:text-primary-300" />
      </div>
    </article>
  );
}
