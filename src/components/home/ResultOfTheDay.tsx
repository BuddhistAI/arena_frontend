import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, RefreshCw } from "lucide-react";
import { useTaskRankings } from "../../hooks/useTaskRankings";
import { scriptLang } from "../../lib/script";
import { coversOf, datesOf, isOpen, summaryOf, taskAndLanguage } from "../platform/aboutTests";
import { makerInName } from "../../data/modelMakers";
import { ModelLogo, ShortName } from "../platform/ModelName";
import { votesOf } from "../platform/plainScore";
import { WithSkill, type RankingRow } from "../platform/RankingChart";
import { Unsettled } from "../platform/RankingCards";
import { judgedBy, rankingMethod, resultLanguage } from "../platform/rankings";
import { boardScale, drawnRows, languagesInAddress } from "../platform/taskRanking";
import { InfoTip } from "../ui/InfoTip";
import { ui } from "../ui/styles";
import { dayNumber, turn, type kindsWithResults } from "./homeContent";

const KICKER = "text-xs font-semibold uppercase tracking-wide text-primary-800 dark:text-primary-200";
/** So many AIs stand in the card; the full ranking has them all. */
const MOST = 5;

/** A bar from zero. Nothing where no honest bar can be drawn. */
function Bar({ length, best = false }: { length: number | null; best?: boolean }) {
  return length === null ? null : (
    <span aria-hidden="true" className={`mt-1.5 block bg-neutral-100 dark:bg-neutral-800 ${best ? "h-3" : "h-1.5"}`}>
      <span data-bar style={{ width: `${length}%` }} className={`block h-full min-w-0.5 ${best ? "bg-primary-600 dark:bg-primary-300" : "bg-primary-400 dark:bg-primary-500"}`} />
    </span>
  );
}

/** Grey places for the best AI and the next ones while the results load. */
function LoadingRows() {
  const { t } = useTranslation();
  return (
    <div role="status" className="mt-3 animate-pulse">
      <span className="sr-only">{t("platform.state.loading")}</span>
      <div aria-hidden="true">
        <div className="h-4 w-1/2 bg-neutral-100 dark:bg-neutral-800" />
        <div className="mt-4 h-10 bg-neutral-100 dark:bg-neutral-800" />
        <div className="mt-2 h-3 bg-neutral-200 dark:bg-neutral-700" />
        {[0, 1, 2, 3].map((row) => <div key={row} className="mt-4 h-7 bg-neutral-100 dark:bg-neutral-800" />)}
        <div className="h-24" />
      </div>
    </div>
  );
}

/**
 * The best AIs of one kind of work, another kind every day. It never changes
 * by itself while a person reads.
 */
export function ResultOfTheDay({ kinds }: {
  /** Null while the list of tests loads. */
  kinds: ReturnType<typeof kindsWithResults> | null;
}) {
  const { t, i18n } = useTranslation();
  const [day] = useState(() => dayNumber());
  // The result in sight stays until the person asks for another, whatever loads again behind it.
  const [chosen, setChosen] = useState("");
  const rankings = useTaskRankings(kinds?.map(({ tests }) => tests) ?? [], true);
  const waits = (index: number) => !rankings[index].board && !rankings[index].error;
  const loading = !kinds || (!chosen && kinds.some((_, index) => waits(index)));
  // A ranking that does not load is left out; the others stand. One AI alone is not the best of any.
  const results = loading ? [] : kinds.flatMap(({ kind }, index) => {
    const { board, tests } = rankings[index];
    return board && board.rows.length > 1 ? [{ kind, board, tests }] : [];
  });
  const again = loading || kinds.some(({ kind }, index) => chosen === kind.id && waits(index));
  const shown = again ? undefined : results.find(({ kind }) => kind.id === chosen) ?? turn(results, day);
  if (shown && shown.kind.id !== chosen) setChosen(shown.kind.id);
  // Without any result, or when the server does not answer.
  if (!again && !shown) return null;

  const main = shown?.tests[0];
  const scale = shown && boardScale(shown.board);
  const method = main && rankingMethod(main);
  const makerOf = (row: RankingRow) => makerInName(row.name, row.model_id, method!);
  // Several names stand without logos, so with their makers.
  const name = (row: RankingRow, withMaker = false) => {
    const short = withMaker ? row.name : row.name.slice(makerOf(row).length);
    return row.skill_name && row.skill_name !== row.name ? `${short} ${t("platform.ranking.withSkill", { skill: row.skill_name })}` : short;
  };
  const [work, language] = main ? taskAndLanguage(main, t) : ["", ""];
  const rows = shown ? drawnRows(shown.board) : [];
  // All with the best number: none of them is number 1 alone.
  const best = scale ? rows.filter((row) => scale.text(row.score) === scale.text(rows[0].score)) : [];
  const next = rows.slice(best.length, Math.max(MOST, best.length));
  const nextResult = () => setChosen(results[(results.findIndex(({ kind }) => kind.id === chosen) + 1) % results.length].kind.id);
  return (
    <section aria-labelledby="result-of-the-day" className={`${ui.card} p-5 sm:p-6`}>
      <div className="flex min-h-6 items-center justify-between gap-3">
        <h2 id="result-of-the-day" className={KICKER}>{t("site.home.today.result")}</h2>
        {results.length > 1 && <button type="button" aria-label={t("site.home.today.another")} title={t("site.home.today.another")} onClick={nextResult}
          className="-my-2.5 -mr-3 inline-flex size-11 shrink-0 items-center justify-center text-neutral-600 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-neutral-400 dark:hover:text-primary-300">
          <RefreshCw size={18} aria-hidden="true" />
        </button>}
      </div>
      {!shown || !main || !scale || !method ? <LoadingRows /> : <>
        {/* After "Show another result" the new one is read out. */}
        <div aria-live="polite" aria-atomic="true">
          <p className="mt-1 break-words text-sm leading-5 text-neutral-600 [&:lang(bo)]:leading-7 dark:text-neutral-400">
            {[work, ...coversOf(shown.tests, i18n.languages), ...(resultLanguage(main) ? [language] : [])].join(" · ")}
          </p>
          <div className="mt-4 flex items-center gap-3">
            {best.length === 1 && <ModelLogo name={best[0].name} modelId={best[0].model_id} method={method} className="!size-9 !text-lg" />}
            <p className="min-w-0 flex-1 font-display text-xl/7 font-bold text-neutral-950 [overflow-wrap:anywhere] [&:lang(bo)]:leading-10 dark:text-neutral-50">
              {best.length > 1 ? t("site.home.today.same", { names: best.map((row) => name(row, true)).join(", ") }) : t("site.home.today.first", { name: name(best[0]) })}
              {best.length === 1 && makerOf(best[0]) && <span className="sr-only"> ({makerOf(best[0]).replace(/:\s*$/, "")})</span>}
            </p>
            <p className="font-display text-3xl font-bold tabular-nums text-primary-700 dark:text-primary-200">{scale.text(best[0].score)}<span className="sr-only"> ({scale.metric})</span></p>
          </div>
          <Bar length={scale.fromZero(best[0].score)} best />
          {/* In sight, because it also says when number 1 can be chance. */}
          {best.length === 1 && next.length > 0 && <p className="mt-1.5 text-xs leading-5 text-neutral-600 dark:text-neutral-400">{scale.lead(best[0].score, next[0].score)}</p>}
        </div>
        {next.length > 0 && <ol start={best.length + 1} aria-label={t("site.find.chart.label", { name: work })} className="mt-4 space-y-3">
          {next.map((row) => (
            <li key={`${row.configuration_id ?? row.model_id}-${row.rank}-${row.name}`} className="text-sm text-neutral-900 dark:text-neutral-100">
              <span className="flex items-center gap-2">
                <ModelLogo name={row.name} modelId={row.model_id} method={method} />
                <span lang={scriptLang(row.name)} className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <ShortName name={row.name} modelId={row.model_id} method={method} />
                  <WithSkill row={row} />
                </span>
                <span className="tabular-nums">{scale.text(row.score)}</span>
              </span>
              <Bar length={scale.fromZero(row.score)} />
            </li>
          ))}
        </ol>}
        <div className="-mr-3 mt-4 flex flex-wrap items-center text-xs leading-5 text-neutral-600 dark:text-neutral-400">
          <p className="min-w-0 flex-1">
            <span className="font-medium text-neutral-900 dark:text-neutral-100">{[scale.metric, scale.higherIsBetter ? "" : t("platform.ranking.lowerIsBetter")].filter(Boolean).join(" · ")}</span>
            <span className="block">{[...new Set(shown.tests.map((test) => t(judgedBy(test))))].join(" · ")}</span>
          </p>
          <InfoTip about={scale.metric}>
            {[scale.note, scale.preference, scale.chance,
              shown.tests.length > 1 || summaryOf(main)?.evaluated_at ? datesOf(shown.tests, t) : ""]
              .filter(Boolean).map((line) => <span key={line} className="block">{line}</span>)}
          </InfoTip>
        </div>
        <Unsettled evaluation={shown.tests.find(isOpen) ?? main} early={shown.tests.some((test) => votesOf(method, test.top_performing?.sample_count).early)} />
        <Link to={`/find?${new URLSearchParams([...shown.kind.tasks.map((task) => ["task", task]), ...languagesInAddress(main)])}`}
          className="-mb-2 mt-1 flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300">
          {t("site.home.today.ranking")}<ArrowRight size={16} aria-hidden="true" />
        </Link>
      </>}
    </section>
  );
}
