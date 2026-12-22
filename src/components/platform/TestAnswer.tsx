import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Trophy, Wallet } from "lucide-react";
import { useSampleQuestions } from "../../hooks/usePlatform";
import { scriptLang } from "../../lib/script";
import type { Evaluation, PlatformLeaderboard } from "../../types/platform";
import { plainQuestions } from "../home/homeContent";
import { formatDate } from "../studio/formUtils";
import { inSentences, itemKind, whatIsTested, whoGraded } from "./aboutTests";
import { votesOf } from "./plainScore";
import { platformStyles as s } from "./platformStyles";
import { AlsoBestValue, BestAI, Unsettled, ValueAI } from "./RankingCards";
import { RankingChart } from "./RankingChart";
import { sameAnswer } from "./rankings";
import { boardOf, boardScale, drawnRows, valueIn } from "./taskRanking";

// The top of the page of a test: what it is, and which AI did best (design:
// docs/designs/2026-12-22-language-in-the-title.md, section 5). All of it
// comes from the results that are open, not from those the rankings use.

/** What the test is, who graded, when, and how many AIs took it. */
export function TestFacts({ evaluation, leaderboard }: {
  evaluation: Evaluation;
  /** The open results; without them, or without a ranking, only what the test is. */
  leaderboard?: PlatformLeaderboard;
}) {
  const { t, i18n } = useTranslation();
  const summary = leaderboard?.result_summary;
  const results = leaderboard?.rows.length ? { method: leaderboard.method, metric_label: leaderboard.metric_label, open: summary?.status === "in_progress" } : undefined;
  return (
    <>
      <p className="max-w-3xl text-base/7 text-neutral-700 [&:lang(bo)]:leading-9 dark:text-neutral-300">
        {inSentences(whatIsTested(evaluation, t, i18n.languages, summary?.case_count ?? undefined),
          results ? whoGraded(evaluation, t, { results, reference: leaderboard?.reference_mode }) : "")}
      </p>
      {results && (
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          {[summary?.evaluated_at ? formatDate(summary.evaluated_at) : t("site.find.card.noDate"), t("platform.find.compared", { count: leaderboard!.rows.length })].join(" · ")}
        </p>
      )}
    </>
  );
}

const PART = "mt-6 border-t border-neutral-200 pt-4 dark:border-neutral-700";
function Part({ title, children }: { title: string; children: ReactNode }) {
  return <section className={PART}><h3 className="text-base font-semibold">{title}</h3>{children}</section>;
}

/** Which AI did best, all of them as bars, an example, and what the numbers say. */
export function TestAnswer({ evaluation, leaderboard, runId, onLatest, onQuestions }: {
  evaluation: Evaluation;
  leaderboard: PlatformLeaderboard;
  /** The run in the address. */
  runId: string | null;
  onLatest: () => void;
  onQuestions: () => void;
}) {
  const { t } = useTranslation();
  const { method, result_summary: summary } = leaderboard;
  const kind = itemKind(evaluation.task);
  const samples = useSampleQuestions(kind === "question" ? evaluation.id : undefined, method, leaderboard.run_id ?? runId);
  const [example] = plainQuestions(samples.data?.items);

  const board = boardOf(leaderboard, evaluation);
  const scale = boardScale(board);
  const [first] = drawnRows(board);
  // The run in a link can be another one than the rankings use.
  const older = Boolean(runId && evaluation.ranking_preview?.run_id !== runId);
  // The server names no best AI of a vote before every AI has enough votes.
  const few = method === "human" && (!evaluation.top_performing || (summary?.least_votes ?? Infinity) < (summary?.minimum_votes_per_model ?? 0));
  const costsConfirmed = leaderboard.candidate_cost_complete !== false && !leaderboard.cost_note && !evaluation.cost_note;
  const { value, noValue } = older || few ? { value: null, noValue: "" } : valueIn(evaluation, board, method,
    { costsConfirmed, outdated: Boolean(evaluation.top_performing && !sameAnswer(evaluation.top_performing, first)) });
  const same = Boolean(value && sameAnswer(value, first));
  const marks = <Unsettled evaluation={{ ...evaluation, top_performing: null, methods: [method], result_summary: summary }} early={votesOf(method, first.sample_count).early} />;
  return (
    <div className={`${s.card} mb-4 p-4 sm:p-6`}>
      <h3 className="mb-2 flex items-center gap-1.5 text-base font-semibold"><Trophy size={16} aria-hidden="true" className="text-primary-700 dark:text-primary-300" />{t("site.find.best.title")}</h3>
      {few ? <div className="flex flex-wrap items-center gap-2 text-base">{t("site.find.best.few")}{marks}</div>
        : <BestAI method={method} board={board} costShown={costsConfirmed && !older} marks={marks} />}
      {older && (
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm">
          {t("site.find.best.selectedRun")}
          <button type="button" className={`${s.textButton} !px-0`} onClick={onLatest}>{t("platform.leaderboards.showLatest")}</button>
        </p>
      )}
      {same && <AlsoBestValue />}
      {value && !same && (
        <div className="mt-4">
          <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-saffron-800 dark:text-saffron-200"><Wallet size={14} aria-hidden="true" />{t("site.find.bestValue")}</p>
          <ValueAI method={method} value={value} best={first} scale={scale} costShown={costsConfirmed} />
        </div>
      )}
      {noValue && <p className="mt-2 text-xs leading-5 text-neutral-600 dark:text-neutral-400">{t(`site.find.card.noValue${noValue}`)}</p>}
      {board.rows.length > 1 && (
        <div className="mt-5">
          <RankingChart explained name={evaluation.name} board={board} total={board.rows.length} method={method} costShown={costsConfirmed} value={value} />
        </div>
      )}
      {kind !== "question" ? (
        <button type="button" className={`${s.textButton} mt-4 !px-0`} onClick={onQuestions}>{t(`site.find.best.items.${kind}`)}<ArrowRight size={15} aria-hidden="true" /></button>
      ) : example && (
        <Part title={t("site.find.best.example")}>
          <p lang={scriptLang(example)} className="mt-1 line-clamp-6 max-w-3xl border-l-2 border-primary-400 pl-3 text-base/7 [overflow-wrap:anywhere] [&:lang(bo)]:leading-9">{example}</p>
          <button type="button" className={`${s.textButton} mt-1 !px-0`} onClick={onQuestions}>{t("site.find.best.questions")}<ArrowRight size={15} aria-hidden="true" /></button>
        </Part>
      )}
      <Part title={t("site.find.best.score")}>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-neutral-700 dark:text-neutral-300">{scale.note || t(method === "script" ? "platform.leaderboards.readScript" : "platform.leaderboards.readElo")}</p>
      </Part>
    </div>
  );
}
