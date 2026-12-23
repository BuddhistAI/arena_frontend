import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { useSampleQuestions } from "../../hooks/usePlatform";
import { scriptLang } from "../../lib/script";
import type { Evaluation, PlatformLeaderboard } from "../../types/platform";
import { InfoTip } from "../ui/InfoTip";
import { plainQuestions } from "../home/homeContent";
import { formatDate } from "../studio/formUtils";
import { gradingNote, itemKind, testFacts } from "./aboutTests";
import { votesOf } from "./plainScore";
import { platformStyles as s } from "./platformStyles";
import { BestAI, EfficientAI, Picks, Unsettled } from "./RankingCards";
import { RankingChart } from "./RankingChart";
import { judgedBy, sameAnswer } from "./rankings";
import { boardOf, boardScale, drawnRows, valueIn } from "./taskRanking";

// The top of the page of a test: what it is, and which AI did best (design:
// docs/designs/2026-12-22-less-text-rankings.md). All of it
// comes from the results that are open, not from those the rankings use.

/** What the test is, who graded and when. */
export function TestFacts({ evaluation, leaderboard }: {
  evaluation: Evaluation;
  /** The open results; without them, or without a ranking, only what the test is. */
  leaderboard?: PlatformLeaderboard;
}) {
  const { t, i18n } = useTranslation();
  const summary = leaderboard?.result_summary;
  const results = leaderboard?.rows.length ? leaderboard : undefined;
  const graded = results ? t(judgedBy(evaluation, results)) : "";
  const note = results ? gradingNote(evaluation, t, { results, reference: results.reference_mode }) : "";
  const date = results ? (summary?.evaluated_at ? formatDate(summary.evaluated_at) : t("site.find.card.noDate")) : "";
  const facts = testFacts(evaluation, t, i18n.languages, summary?.case_count ?? undefined);
  return (
    <div className="text-sm text-neutral-600 dark:text-neutral-400">
      {/* In the line, so that the sign never stands alone on the next one. */}
      {[...facts, date, graded].filter(Boolean).join(" · ")}
      {note && <InfoTip about={graded}>{note}</InfoTip>}
    </div>
  );
}


/** The two picks, all AIs as bars, and an example. */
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
  const marks = <Unsettled evaluation={{ ...evaluation, top_performing: null, methods: [method], result_summary: summary }} early={votesOf(method, first.sample_count).early} />;
  return (
    <div className={`${s.card} mb-4 p-4 sm:p-6`}>
      <h3 className="sr-only">{t("site.find.best.title")}</h3>
      <Picks board={board} reason={noValue}
        best={few ? <div className="flex flex-wrap items-center gap-2 text-base">{t("site.find.best.few")}{marks}</div>
          : <BestAI method={method} board={board} costShown={costsConfirmed && !older} marks={marks} />}
        efficient={<EfficientAI method={method} value={value} best={first} scale={scale} costShown={costsConfirmed} reason={noValue} />} />
      {older && (
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm">
          {t("site.find.best.selectedRun")}
          <button type="button" className={`${s.textButton} !px-0`} onClick={onLatest}>{t("platform.leaderboards.showLatest")}</button>
        </p>
      )}
      {board.rows.length > 1 && (
        <div className="mt-6 sm:mt-10">
          <RankingChart name={evaluation.name} board={board} total={board.rows.length} method={method} costShown={costsConfirmed} value={value} metricShown={few} />
        </div>
      )}
      {kind !== "question" ? (
        <button type="button" className={`${s.textButton} mt-4 !px-0`} onClick={onQuestions}>{t(`site.find.best.items.${kind}`)}<ArrowRight size={15} aria-hidden="true" /></button>
      ) : example && (
        <section className="mt-5 border-t border-neutral-200 pt-4 dark:border-neutral-700">
          <h3 className="text-sm font-semibold">{t("site.find.best.example")}</h3>
          <p lang={scriptLang(example)} className="mt-1 line-clamp-6 max-w-3xl border-l-2 border-primary-400 pl-3 text-base/7 [overflow-wrap:anywhere] [&:lang(bo)]:leading-9">{example}</p>
          <button type="button" className={`${s.textButton} mt-1 !px-0`} onClick={onQuestions}>{t("site.find.best.questions")}<ArrowRight size={15} aria-hidden="true" /></button>
        </section>
      )}
    </div>
  );
}
