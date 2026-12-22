import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, RefreshCw } from "lucide-react";
import { useTaskRankings } from "../../hooks/useTaskRankings";
import { coversOf, isOpen, taskAndLanguage } from "../platform/aboutTests";
import { makerInName } from "../../data/modelMakers";
import { votesOf } from "../platform/plainScore";
import type { RankingRow } from "../platform/RankingChart";
import { ScoreNotes, Unsettled } from "../platform/RankingCards";
import { rankingMethod } from "../platform/rankings";
import { boardScale, drawnRows, languagesInAddress } from "../platform/taskRanking";
import { EmptyBars, TopBars } from "../platform/TopBars";
import { ui } from "../ui/styles";
import { assistantAndOther, dayNumber, type kindsWithResults } from "./homeContent";

const KICKER = "text-xs font-semibold uppercase tracking-wide text-primary-800 dark:text-primary-200";

/**
 * One fact from the rankings, another one every day: the best AIs of a kind
 * of work, or a known assistant beside the best other AI. It never changes by
 * itself while a person reads.
 */
export function ResultOfTheDay({ kinds, fallback }: {
  /** Null while the list of tests loads. */
  kinds: ReturnType<typeof kindsWithResults> | null;
  /** Without any result, or when the server does not answer. */
  fallback: React.ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const [more, setMore] = useState(0);
  const step = dayNumber() + more;
  // First through the kinds of work, then through the kinds of facts. Only this result is loaded.
  const today = kinds?.length ? kinds[step % kinds.length] : undefined;
  const [ranking] = useTaskRankings(today ? [today.tests] : [], true);
  if ((kinds && !today) || ranking?.error) return fallback;

  const board = ranking?.board;
  const main = ranking?.tests[0];
  const pair = board && assistantAndOther(board);
  const compared = Math.floor(step / (kinds?.length ?? 1)) % 2 === 0 ? pair : null;
  const rows = compared ?? (board ? drawnRows(board).slice(0, 3) : []);
  const scale = board && boardScale(board);
  const method = main && rankingMethod(main);
  const name = (row: RankingRow) => row.name.slice(makerInName(row.name, row.model_id, method!).length);
  const [work, language] = main ? taskAndLanguage(main, t) : ["", ""];
  const hasMore = Boolean(kinds && (kinds.length > 1 || pair));
  return (
    <section aria-labelledby="result-of-the-day" className={`${ui.card} p-5 sm:p-6`}>
      <h2 id="result-of-the-day" className={KICKER}>{t("site.home.today.result")}</h2>
      {!main || !scale || !method ? (
        <div className="mt-24" role="status"><EmptyBars loading /><span className="sr-only">{t("platform.state.loading")}</span><div className="h-32" /></div>
      ) : <>
        {/* After "Show another result" the new one is read out. */}
        <div aria-live={more ? "polite" : "off"} className="min-h-22">
          <p className="mt-2 break-words text-xs leading-5 text-neutral-600 dark:text-neutral-400">
            {[work, ...coversOf(ranking.tests, i18n.languages), language].join(" · ")}
          </p>
          <p className="mt-1 font-display text-xl/7 font-bold text-neutral-950 [overflow-wrap:anywhere] [&:lang(bo)]:leading-10 dark:text-neutral-50">
            {compared ? t("site.home.today.ahead", { first: name(compared[0]), second: name(compared[1]) })
              : t("site.home.today.first", { name: name(rows[0]) })}
          </p>
        </div>
        <div className="mt-4"><TopBars name={work} rows={rows} scale={scale} method={method} /></div>
        <div className="mt-3 text-xs leading-5 text-neutral-600 dark:text-neutral-400">
          <ScoreNotes tests={ranking.tests} scale={scale} rows={compared ? [] : rows} />
          <Unsettled evaluation={ranking.tests.find(isOpen) ?? main} early={ranking.tests.some((test) => votesOf(method, test.top_performing?.sample_count).early)} />
        </div>
      </>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
        {today && <Link to={`/find?${new URLSearchParams([...today.kind.tasks.map((task) => ["task", task]), ...languagesInAddress(today.tests[0])])}`}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300">
          {t("site.home.today.ranking")}<ArrowRight size={16} aria-hidden="true" />
        </Link>}
        {hasMore && <button type="button" className={`${ui.quiet} -mx-3`} onClick={() => setMore(more + 1)}>
          <RefreshCw size={16} aria-hidden="true" />{t("site.home.today.another")}
        </button>}
      </div>
    </section>
  );
}
