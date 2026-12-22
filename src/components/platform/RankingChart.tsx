import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { scriptLang } from "../../lib/script";
import type { EvaluationMethod, LeaderboardEntry, RankingPreview, Recommendation } from "../../types/platform";
import { ModelLogo } from "./ModelName";
import { formatCost } from "./platformUtils";
import { chartScale, sameAnswer } from "./rankings";

/** The most bars in one chart. */
const MAX_BARS = 15;
/** So few bars fit a phone without moving the row sideways. */
const FEW_BARS = 4;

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
export function RankingChart({ name, rows: all, total = all.length, loading = false, metric, higherIsBetter, method, costShown, value }: {
  /** The name of the test. */
  name: string;
  rows: RankingRow[];
  /** How many AIs the ranking has, when ``rows`` holds only the best. */
  total?: number;
  /** The other rows are on their way. The scale depends on them, so the bars
   *  wait too; their places are kept, so nothing jumps. */
  loading?: boolean;
  metric: string;
  higherIsBetter: boolean;
  method: EvaluationMethod;
  costShown: boolean;
  /** The Best value, when the page shows one: its bar has that color. */
  value?: Recommendation | null;
}) {
  const { t, i18n } = useTranslation();
  const rows = [...all].sort((a, b) => a.rank - b.rank).slice(0, MAX_BARS);
  const pending = loading && total > rows.length;
  const waiting = pending ? Math.min(MAX_BARS, total) - rows.length : 0;
  const scale = chartScale(rows.map((row) => row.score), metric, higherIsBetter);
  const ticks = pending ? [] : scale.ticks;
  const bars = rows.length + waiting;
  // Room for the number above the tallest bar.
  const height = (percent: number) => `calc((100% - 1.75rem) * ${percent / 100})`;
  const isValue = (row: RankingRow, index: number) => Boolean(index && value && sameAnswer(row, value));
  const color = (row: RankingRow, index: number) =>
    index === 0 ? "bg-primary-600 dark:bg-primary-300"
      : isValue(row, index) ? "bg-saffron-500 dark:bg-saffron-400" : "bg-primary-400 dark:bg-primary-500";
  const bar = "w-3/5 max-w-28 shrink-0 rounded-t-sm";
  return (
    <div>
      <p className="mb-3 text-xs leading-5 text-neutral-600 dark:text-neutral-400">
        {pending ? t("platform.state.updating") : <>
          <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{scale.metric}</span>
          {["", t(scale.higherIsBetter ? "platform.ranking.higherIsBetter" : "platform.ranking.lowerIsBetter"), scale.start,
            total > rows.length ? t("site.find.chart.best", { shown: rows.length, total }) : ""].filter((part, index) => !index || part).join(" · ")}
        </>}
      </p>
      <div className="relative [--plot:9.5rem] sm:[--plot:13rem] lg:[--plot:16rem]">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-(--plot)">
          {ticks.map((tick) => (
            <span key={tick.text} style={{ bottom: height(tick.length) }}
              className="absolute inset-x-0 flex translate-y-1/2 items-center gap-1.5 text-xs tabular-nums text-neutral-600 dark:text-neutral-400">
              <span className="w-9 shrink-0">{tick.text}</span>
              <span className={`h-px flex-1 ${tick.length ? "bg-neutral-200 dark:bg-neutral-700" : "bg-neutral-400 dark:bg-neutral-500"}`} />
            </span>
          ))}
        </div>
        <ol aria-label={t("site.find.chart.label", { name })} tabIndex={0}
          style={{ "--bar": bars > FEW_BARS ? "4.75rem" : "4rem" } as CSSProperties}
          className="relative ml-10 flex overflow-x-auto [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-primary-500">
          {rows.map((row, index) => {
            const length = scale.length(row.score);
            const details = [
              scale.mistakes(row.score),
              row.sample_count == null ? "" : t(method === "script" ? "site.find.card.items" : "platform.status.comparisons", { count: row.sample_count }),
              costShown && row.avg_cost_usd != null ? t("site.find.card.cost", { cost: formatCost(row.avg_cost_usd) }) : "",
            ].filter(Boolean);
            return (
              <li key={`${row.configuration_id ?? row.model_id}-${row.rank}-${row.name}`}
                className="group/bar relative flex min-w-(--bar) flex-1 flex-col lg:min-w-16">
                <span lang={scriptLang(row.name)} className="order-2 flex min-w-0 flex-col items-center gap-1.5 px-1 pb-1 pt-2.5 text-center text-xs/4 text-neutral-900 dark:text-neutral-100">
                  <ModelLogo name={row.name} modelId={row.model_id} method={method} />
                  <span className={`min-w-0 max-w-32 [overflow-wrap:anywhere] ${index === 0 ? "font-semibold" : ""}`}>
                    <span>{row.name}</span>
                    <WithSkill row={row} />
                    {isValue(row, index) && <span lang={i18n.language} className="block font-semibold text-saffron-800 dark:text-saffron-200">{t("site.find.bestValue")}</span>}
                  </span>
                </span>
                <span className="flex h-(--plot) flex-col items-center justify-end gap-1">
                  {pending ? <span aria-hidden="true" className={`h-1/3 animate-pulse bg-neutral-200 dark:bg-neutral-700 ${bar}`} /> : <>
                    {/* The color of the panel behind the number keeps the lines of the scale off it. */}
                    <span className={`bg-(--surface) px-1 text-sm tabular-nums text-neutral-900 dark:text-neutral-100 ${index === 0 ? "font-semibold" : ""}`}>{scale.text(row.score)}</span>
                    {length !== null && <span aria-hidden="true" data-bar style={{ height: height(length) }}
                      className={`relative min-h-0.5 ${bar} ${color(row, index)}`}>
                      {/* A cut near the foot: the bar does not start at zero. */}
                      {scale.start && length > 15 && <span className="absolute inset-x-0 bottom-2 h-1 -skew-y-6 bg-(--surface)" />}
                    </span>}
                  </>}
                </span>
                <BarDetails lines={pending ? [] : details} place={index === 0 ? "left-0" : index === bars - 1 ? "right-0" : "left-1/2 -translate-x-1/2"} />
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
      {!pending && scale.note && <p className="mt-3 max-w-3xl text-xs leading-5 text-neutral-600 dark:text-neutral-400">{scale.note}</p>}
    </div>
  );
}
