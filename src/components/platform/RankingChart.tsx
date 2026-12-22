import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { scriptLang } from "../../lib/script";
import type { EvaluationMethod, LeaderboardEntry, RankingPreview, Recommendation } from "../../types/platform";
import { InfoTip } from "../ui/InfoTip";
import { ModelLogo, ShortName } from "./ModelName";
import { formatCost } from "./platformUtils";
import { sameAnswer } from "./rankings";
import { allHaveRanges, boardScale, drawnRows, hasRanges, MAX_BARS, rangeOf, type Board } from "./taskRanking";

/** So few bars fit a phone without moving the row sideways. */
const FEW_BARS = 4;
/** Only a very long word may be cut. Others may stand a little over their
 *  place: a browser can have small spaces but a smallest size for letters. */
const hasLongWord = ({ name, skill_name }: RankingRow) => `${name} ${skill_name ?? ""}`.split(/[\s-]/).some((word) => word.length > 10);

export type RankingRow = RankingPreview["rows"][number] & Partial<Pick<LeaderboardEntry, "sample_count" | "avg_cost_usd">>;

/** The skill an AI worked with: the same model can be in a ranking with and
 *  without one. A submitted skill has the skill's name as its own. */
export function WithSkill({ row, className = "text-xs/4" }: { row: Pick<Recommendation, "name" | "skill_name">; className?: string }) {
  const { t } = useTranslation();
  if (!row.skill_name || row.skill_name === row.name) return null;
  return <span className={`block font-normal text-neutral-600 dark:text-neutral-400 ${className}`}>{t("site.find.card.withSkill", { name: row.skill_name })}</span>;
}

/** What is behind one bar, for a mouse. The full results hold the same
 *  numbers in a table, for everyone. */
function BarDetails({ lines, place }: { lines: string[]; place: string }) {
  if (!lines.length) return null;
  return (
    <span aria-hidden="true"
      className={`pointer-events-none absolute top-2 z-20 w-max max-w-56 border border-neutral-300 bg-white px-3 py-2 text-left text-xs leading-5 text-neutral-800 opacity-0 shadow-lg transition-opacity group-hover/bar:opacity-100 max-lg:hidden dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100 ${place}`}>
      {lines.map((line) => <span key={line} className="block">{line}</span>)}
    </span>
  );
}

/**
 * A ranking as upright bars, best first, with the scale at the left. When the
 * bars need more width than there is, the row moves sideways, not the page.
 */
export function RankingChart({ name, board, total, method, costShown, value, metricShown = false }: {
  /** The name of the ranking. */
  name: string;
  /** Null while the results are loading. The scale depends on all of them, so
   *  the bars wait; their places are kept, so nothing jumps. */
  board: Board | null;
  /** How many AIs the ranking has. */
  total: number;
  method: EvaluationMethod;
  costShown: boolean;
  /** The Best value, when the page shows one: its bar has that color. */
  value?: Recommendation | null;
  /** Nothing above the chart says what the numbers are. */
  metricShown?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const rows = board ? drawnRows(board) : [];
  const waiting = board ? 0 : Math.min(MAX_BARS, total);
  const scale = board && boardScale(board);
  const bars = rows.length + waiting;
  // Room for the number above the tallest bar.
  const height = (percent: number) => `calc((100% - 1.75rem) * ${percent / 100})`;
  // AIs with the same number are all the best.
  const isBest = (row: RankingRow) => Boolean(scale) && scale!.text(row.score) === scale!.text(rows[0].score);
  const isValue = (row: RankingRow, index: number) => Boolean(index && value && sameAnswer(row, value));
  const color = (row: RankingRow, index: number) =>
    isBest(row) ? "bg-primary-600 dark:bg-primary-300"
      : isValue(row, index) ? "bg-saffron-500 dark:bg-saffron-400" : "bg-primary-400 dark:bg-primary-500";
  const bar = "w-3/5 max-w-28 shrink-0 rounded-t-sm";
  return (
    // On a phone, what stands above the bars moves them off the first screen.
    <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-6">
      {/* Only what a person needs to not read the bars wrongly. On a phone it
          stands under them, unless the bars themselves would mislead without it. */}
      <div className={`flex flex-wrap items-center text-xs leading-5 text-neutral-600 lg:col-span-full dark:text-neutral-400 ${scale?.start || scale?.higherIsBetter === false ? "mb-1.5" : "max-sm:order-last max-sm:mt-2 sm:mb-1.5"}`}>
        {!board || !scale ? t("platform.state.loading") : <>
          <span className={scale.plain && !metricShown ? "sr-only" : "mr-1.5 font-semibold text-neutral-900 dark:text-neutral-100"}>{scale.metric}{t("site.find.about.end")} </span>
          <span className="mr-3 empty:hidden">{[
            scale.higherIsBetter ? "" : t("platform.ranking.lowerIsBetter"),
            scale.start,
            allHaveRanges(board) ? "" : scale.chance,
            total > rows.length ? t("site.find.chart.best", { shown: rows.length, total }) : "",
          ].filter(Boolean).join(" · ")}</span>
          {hasRanges(board) && <>
            <span aria-hidden="true" className="mr-1.5 inline-block h-3 w-1.5 border-y border-neutral-500 dark:border-neutral-400"><span className="mx-auto block h-full w-px bg-neutral-500 dark:bg-neutral-400" /></span>
            {t("site.find.chart.range")}
            <InfoTip about={t("site.find.chart.range")}>{t("site.find.chart.rangeHow")}</InfoTip>
          </>}
        </>}
      </div>
      <div className="relative lg:col-span-full [--plot:9.5rem] sm:[--plot:13rem] lg:[--plot:16rem]">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-(--plot)">
          {scale?.ticks.map((tick) => (
            <span key={tick.length} style={{ bottom: height(tick.length) }}
              className="absolute inset-x-0 flex translate-y-1/2 items-center gap-1.5 text-xs tabular-nums text-neutral-600 dark:text-neutral-400">
              <span className="w-9 shrink-0">{tick.text}</span>
              <span className={`h-px flex-1 ${tick.length ? "bg-neutral-200 dark:bg-neutral-700" : "bg-neutral-400 dark:bg-neutral-500"}`} />
            </span>
          ))}
        </div>
        <ol aria-label={t("site.find.chart.label", { name })} tabIndex={0}
          style={{ "--bar": bars > FEW_BARS ? "4.75rem" : "4rem" } as CSSProperties}
          className="relative ml-10 flex overflow-x-auto [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-primary-500">
          {scale && rows.map((row, index) => {
            const length = scale.length(row.score);
            const range = board && rangeOf(board, row);
            const low = range && scale.length(range.low);
            const high = range && scale.length(range.high);
            const between = range ? t("site.find.chart.between", { low: scale.text(range.low), high: scale.text(range.high) }) : "";
            const details = [
              scale.mistakes(row.score),
              between,
              row.sample_count == null ? "" : t(method === "script" ? "site.find.card.items" : "platform.status.comparisons", { count: row.sample_count }),
              costShown && row.avg_cost_usd != null ? t("site.find.card.cost", { cost: formatCost(row.avg_cost_usd) }) : "",
            ].filter(Boolean);
            return (
              <li key={`${row.configuration_id ?? row.model_id}-${row.rank}-${row.name}`}
                className="group/bar relative flex min-w-(--bar) flex-1 flex-col lg:min-w-16">
                <span lang={scriptLang(row.name)} className="order-2 flex min-w-0 flex-col items-center gap-1.5 pb-1 pt-2.5 text-center tracking-tight text-xs/4 text-neutral-900 dark:text-neutral-100">
                  <ModelLogo name={row.name} modelId={row.model_id} method={method} />
                  <span data-bar-name className={`min-w-0 max-w-full ${hasLongWord(row) ? "break-words" : ""} ${isBest(row) ? "font-semibold" : ""}`}>
                    <span><ShortName name={row.name} modelId={row.model_id} method={method} /></span>
                    <WithSkill row={row} />
                    {isValue(row, index) && <span lang={i18n.language} className="block font-semibold text-saffron-800 dark:text-saffron-200">{t("site.find.bestValue")}</span>}
                  </span>
                </span>
                <span className="relative block h-(--plot)">
                  {length !== null && <span aria-hidden="true" data-bar style={{ height: height(length) }}
                    className={`absolute bottom-0 left-1/2 min-h-0.5 -translate-x-1/2 ${bar} ${color(row, index)}`}>
                    {/* A cut near the foot: the bar does not start at zero. */}
                    {scale.start && length > 15 && <span className="absolute inset-x-0 bottom-2 h-1 -skew-y-6 bg-(--surface)" />}
                  </span>}
                  {range && low !== null && high !== null && length !== null && <>
                    {/* Two parts: one in front of the bar, one above it. */}
                    <span aria-hidden="true" style={{ bottom: height(low), height: height(length - low) }}
                      className="absolute left-1/2 w-2 -translate-x-1/2 border-b border-white dark:border-neutral-950"><span className="mx-auto block h-full w-px bg-white dark:bg-neutral-950" /></span>
                    <span aria-hidden="true" data-range style={{ bottom: height(length), height: height(high - length) }}
                      className="absolute left-1/2 w-2 -translate-x-1/2 border-t border-neutral-500 dark:border-neutral-400"><span className="mx-auto block h-full w-px bg-neutral-500 dark:bg-neutral-400" /></span>
                  </>}
                  {/* The color of the panel behind the number keeps the lines of the scale off it. */}
                  <span style={{ bottom: `calc(${height(high ?? length ?? 0)} + 0.25rem)` }}
                    className={`absolute left-1/2 -translate-x-1/2 bg-(--surface) px-1 text-sm tabular-nums text-neutral-900 dark:text-neutral-100 ${isBest(row) ? "font-semibold" : ""}`}>{scale.text(row.score)}</span>
                  {between && <span className="sr-only">{between}</span>}
                </span>
                <BarDetails lines={details} place={index === 0 ? "left-0" : index === bars - 1 ? "right-0" : "left-1/2 -translate-x-1/2"} />
              </li>
            );
          })}
          {Array.from({ length: waiting }, (_, index) => (
            <li key={index} aria-hidden="true" className="flex h-(--plot) min-w-(--bar) flex-1 items-end justify-center lg:min-w-16">
              <span className={`h-1/3 animate-pulse bg-neutral-200 dark:bg-neutral-700 ${bar}`} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
