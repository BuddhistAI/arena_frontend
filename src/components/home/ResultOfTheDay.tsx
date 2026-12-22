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
import { dayNumber, factsOf, turn, type Fact, type kindsWithResults } from "./homeContent";

const KICKER = "text-xs font-semibold uppercase tracking-wide text-primary-800 dark:text-primary-200";

const keyOf = ({ id, work }: Fact) => `${id} ${work}`;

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
  const [day] = useState(() => dayNumber());
  // The fact in sight stays until the person asks for another, whatever loads again behind it.
  const [chosen, setChosen] = useState("");
  const rankings = useTaskRankings(kinds?.map(({ tests }) => tests) ?? [], true);
  const waits = (index: number) => !rankings[index].board && !rankings[index].error;
  const loading = !kinds || (!chosen && kinds.some((_, index) => waits(index)));
  // A ranking that does not load is left out; the others stand.
  const loaded = (kinds ?? []).flatMap(({ kind }, index) => {
    const { board, tests } = rankings[index];
    return board ? [{ work: kind.id, kind, board, tests }] : [];
  });
  const facts = loading ? [] : factsOf(loaded);
  const again = loading || kinds.some(({ kind }, index) => chosen.endsWith(` ${kind.id}`) && waits(index));
  const fact = again ? undefined : facts.find((one) => keyOf(one) === chosen) ?? turn(facts, day);
  if (fact && keyOf(fact) !== chosen) setChosen(keyOf(fact));
  if (!again && !fact) return fallback;

  const shown = loaded.find(({ work }) => work === fact?.work);
  const main = shown?.tests[0];
  const scale = shown && boardScale(shown.board);
  const method = main && rankingMethod(main);
  const name = (row: RankingRow) => {
    const short = row.name.slice(makerInName(row.name, row.model_id, method!).length);
    return row.skill_name && row.skill_name !== row.name ? `${short} ${t("platform.ranking.withSkill", { skill: row.skill_name })}` : short;
  };
  const [work, language] = main ? taskAndLanguage(main, t) : ["", ""];
  // All with the best number: none of them is number 1 alone.
  const best = fact && shown && scale ? drawnRows(shown.board).filter((row) => scale.text(row.score) === scale.text(fact.rows[0].score)) : [];
  // The places of a pair are said only when nobody shares them.
  const noneShared = fact && shown && scale && fact.rows.every((row) => shown.board.rows.filter((other) => scale.text(other.score) === scale.text(row.score)).length === 1);
  return (
    <section aria-labelledby="result-of-the-day" className={`${ui.card} p-5 sm:p-6`}>
      <h2 id="result-of-the-day" className={KICKER}>{t("site.home.today.result")}</h2>
      {!fact || !shown || !main || !scale || !method ? (
        <div className="mt-24" role="status"><EmptyBars loading /><span className="sr-only">{t("platform.state.loading")}</span><div className="h-32" /></div>
      ) : <>
        {/* After "Show another result" the new one is read out. */}
        <div aria-live="polite" aria-atomic="true" className="min-h-22">
          <p className="mt-2 break-words text-xs leading-5 text-neutral-600 dark:text-neutral-400">
            {[work, ...coversOf(shown.tests, i18n.languages), language].join(" · ")}
          </p>
          <p className="mt-1 font-display text-xl/7 font-bold text-neutral-950 [overflow-wrap:anywhere] [&:lang(bo)]:leading-10 dark:text-neutral-50">
            {fact.id === "ahead" ? t("site.home.today.ahead", { first: name(fact.rows[0]), second: name(fact.rows[1]) })
              : best.length > 1 ? t("site.home.today.same", { names: best.map(name).join(", ") })
                : t("site.home.today.first", { name: name(fact.rows[0]) })}
          </p>
        </div>
        <div className="mt-4"><TopBars name={work} rows={fact.rows} scale={scale} method={method} /></div>
        <div className="mt-3 text-xs leading-5 text-neutral-600 dark:text-neutral-400">
          <ScoreNotes tests={shown.tests} scale={scale} rows={fact.id === "first" ? fact.rows : []} />
          {fact.id === "ahead" ? noneShared && <p>{t("site.home.today.places", { first: fact.rows[0].rank, second: fact.rows[1].rank, total: shown.board.rows.length })}</p>
            : !scale.preference && best.length < 2 && <p>{t("site.find.chart.chance")}</p>}
          <Unsettled evaluation={shown.tests.find(isOpen) ?? main} early={shown.tests.some((test) => votesOf(method, test.top_performing?.sample_count).early)} />
        </div>
      </>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
        {shown && main && <Link to={`/find?${new URLSearchParams([...shown.kind.tasks.map((task) => ["task", task]), ...languagesInAddress(main)])}`}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300">
          {t("site.home.today.ranking")}<ArrowRight size={16} aria-hidden="true" />
        </Link>}
        {facts.length > 1 && <button type="button" className={`${ui.quiet} -mx-3`} onClick={() => setChosen(keyOf(facts[(facts.findIndex((one) => keyOf(one) === chosen) + 1) % facts.length]))}>
          <RefreshCw size={16} aria-hidden="true" />{t("site.home.today.another")}
        </button>}
      </div>
    </section>
  );
}
