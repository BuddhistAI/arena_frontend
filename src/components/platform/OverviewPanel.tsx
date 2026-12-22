import type { MouseEvent } from "react";
import { Link, type To } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { useTaskRankings, type TaskRanking } from "../../hooks/useTaskRankings";
import { scriptLang } from "../../lib/script";
import type { Evaluation } from "../../types/platform";
import { coversOf, isOpen, summaryOf, taskAndLanguage, testFacts } from "./aboutTests";
import { ShortName } from "./ModelName";
import { OtherLanguages } from "./OtherLanguages";
import { platformStyles as s } from "./platformStyles";
import { votesOf } from "./plainScore";
import { Unsettled } from "./RankingCards";
import { judgedBy, rankingMethod } from "./rankings";
import { boardScale, drawnRows, efficientIn, isOfKind, type Kind } from "./taskRanking";
import { LoadingBars, TopBars } from "./TopBars";

/** The best AIs of a kind of work in Overview. */
const BEST = 3;

const OPEN = "inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300";
/** The rows of all columns line up: title, what it covers, bars, what the numbers are, link. */
const COLUMN = "row-span-5 grid min-w-0 grid-rows-subgrid gap-y-0 p-4 sm:p-5";

function Column({ kind, ranking, others, none, linkOf, languageShown, empty, onOpen }: {
  kind: Kind;
  ranking?: TaskRanking;
  /** Without a ranking: the results in other languages. */
  others: Evaluation[];
  none: string;
  linkOf: (kind: Kind, test?: Evaluation) => To;
  /** Whether to say the language of a test: the page has not said it yet. */
  languageShown: (test: Evaluation) => boolean;
  empty: string;
  onOpen: (event: MouseEvent) => void;
}) {
  const { t, i18n } = useTranslation();
  const titleId = `overview-${kind.id}`;
  const main = ranking?.tests[0];
  const link = linkOf(kind, main);
  const title = (
    <h3 id={titleId} className="font-display text-lg/6 font-bold text-neutral-950 [&:lang(bo)]:leading-9 dark:text-neutral-50">
      <Link to={link} onClick={onOpen} className="underline-offset-2 hover:underline">{t(kind.label)}</Link>
    </h3>
  );
  if (!ranking || !main) return (
    // On a phone, where one stands under the other, results come first.
    <article aria-labelledby={titleId} className="row-span-5 min-w-0 p-4 max-sm:order-last sm:p-5">
      {title}
      <div className="mt-1">
        {others.length ? <OtherLanguages message={none} tests={others} linkOf={(test) => linkOf(kind, test)} onOpen={onOpen} /> : <>
          <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">{empty && t(empty)}</p>
          <Link to={link} onClick={onOpen} className={`${OPEN} mt-1`}>{t("site.find.columns.help")}<ArrowRight size={16} aria-hidden="true" /></Link>
        </>}
      </div>
    </article>
  );
  const { board, tests, error, retry } = ranking;
  const { value } = efficientIn(ranking);
  const method = rankingMethod(main);
  const scale = board && boardScale(board);
  const rows = board ? drawnRows(board) : [];
  const count = board?.rows.length ?? summaryOf(main)?.entry_count ?? 0;
  const [, own] = taskAndLanguage(main, t);
  return (
    <article aria-labelledby={titleId} className={COLUMN}>
      {title}
      <p className="mt-1 break-words text-xs leading-5 text-neutral-600 dark:text-neutral-400">
        {[
          ...(tests.length > 1 ? [t("site.find.card.average", { count: tests.length }), ...coversOf(tests, i18n.languages), languageShown(main) ? own : ""]
            : testFacts(main, t, i18n.languages, { language: languageShown(main) })),
          ...new Set(tests.map((test) => t(judgedBy(test)))),
        ].filter(Boolean).join(" · ")}
      </p>
      <div className="mt-1 min-w-0 sm:mt-5">
        {error ? <div role="alert" className="text-sm">
          <p>{t("site.find.columns.failed")}</p>
          <button type="button" className={`${s.secondaryButton} mt-2`} onClick={retry}>{t("platform.state.tryAgain")}</button>
        </div>
          : scale ? <TopBars name={t(kind.label)} rows={rows.slice(0, BEST)} scale={scale} method={method} />
            : <LoadingBars />}
      </div>
      <div className="mt-3 text-xs leading-5 text-neutral-600 dark:text-neutral-400">
        {scale && <p>{[scale.metric, scale.higherIsBetter ? "" : t("platform.ranking.lowerIsBetter")].filter(Boolean).join(" · ")}</p>}
        {scale && <p>
          <span className="font-semibold text-saffron-800 dark:text-saffron-200">{t("site.find.bestValue")}: </span>
          {value ? <span lang={scriptLang(value.name)}><ShortName name={value.name} modelId={value.model_id} method={method} /></span> : t("site.find.best.toDecide")}
        </p>}
        <Unsettled evaluation={tests.find(isOpen) ?? main} early={tests.some((test) => votesOf(method, test.top_performing?.sample_count).early)} />
      </div>
      <Link to={link} onClick={onOpen} className={OPEN}>
        {t("site.find.columns.all", { count })}
        <span className="sr-only">: {t(kind.label)}</span>
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </article>
  );
}

/**
 * Overview: the main kinds of work side by side, with the best AIs of each.
 * There is no overall score: no AI took all the tests.
 */
export function OverviewPanel({ kinds, leads, othersOf, none, linkOf, languageShown, empty, onOpen }: {
  kinds: Kind[];
  /** The tests that lead the kinds of work that have results. */
  leads: Evaluation[][];
  /** The results of a kind of work that has none in the chosen language. */
  othersOf: (kind: Kind) => Evaluation[];
  /** What to say then. */
  none: string;
  linkOf: (kind: Kind, test?: Evaluation) => To;
  /** Whether to say the language of a test: the page has not said it yet. */
  languageShown: (test: Evaluation) => boolean;
  /** What to say of a kind of work without results. */
  empty: string;
  /** After a link: the page stays, so the keyboard goes on at the results. */
  onOpen: (event: MouseEvent) => void;
}) {
  const { t } = useTranslation();
  const rankings = useTaskRankings(leads);
  return (
    <section aria-labelledby="overview-title">
      <h2 id="overview-title" className="sr-only">{t("site.find.columns.title")}</h2>
      <div className="sharp-grid grid-flow-row sm:grid-cols-2 lg:grid-cols-4">
        {kinds.map((kind) => (
          <Column key={kind.id} kind={kind} ranking={rankings.find(({ tests }) => isOfKind(kind, tests[0]))}
            others={othersOf(kind)} none={none} linkOf={linkOf} languageShown={languageShown} empty={empty} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}
