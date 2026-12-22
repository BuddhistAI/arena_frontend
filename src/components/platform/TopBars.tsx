import { useTranslation } from "react-i18next";
import { scriptLang } from "../../lib/script";
import type { EvaluationMethod } from "../../types/platform";
import { ModelLogo, ShortName } from "./ModelName";
import { WithSkill, type RankingRow } from "./RankingChart";
import type { ChartScale } from "./rankings";

/** The size of the plot, for the bars and for what stands in their place. */
const PLOT = "flex h-32 items-end justify-center lg:h-44";

/** A few AIs of a ranking as upright bars, from zero, the best one dark. The
 *  numbers are those of the whole ranking. */
export function TopBars({ name, rows, scale, method }: { name: string; rows: RankingRow[]; scale: ChartScale; method: EvaluationMethod }) {
  const { t } = useTranslation();
  return (
    <ol aria-label={t("site.find.chart.label", { name })} className="flex justify-center">
      {rows.map((row) => {
        const length = scale.fromZero(row.score);
        // Two with the same number are both the best.
        const best = scale.text(row.score) === scale.text(rows[0].score);
        return (
          <li key={`${row.configuration_id ?? row.model_id}-${row.rank}-${row.name}`} className="flex min-w-0 max-w-40 flex-1 flex-col">
            <span lang={scriptLang(row.name)} className="order-2 flex flex-col items-center gap-1.5 border-t border-neutral-400 px-1 pt-2.5 text-center text-xs/4 text-neutral-900 dark:border-neutral-500 dark:text-neutral-100">
              <ModelLogo name={row.name} modelId={row.model_id} method={method} />
              <span className={`min-w-0 max-w-full [overflow-wrap:anywhere] ${best ? "font-semibold" : ""}`}>
                <span><ShortName name={row.name} modelId={row.model_id} method={method} /></span>
                <WithSkill row={row} />
              </span>
            </span>
            <span className={`${PLOT} flex-col !items-center !justify-end gap-1`}>
              <span className={`tabular-nums text-neutral-900 dark:text-neutral-50 ${best ? "text-xl/6 font-bold" : "text-sm"}`}>{scale.text(row.score)}</span>
              {length !== null && <span aria-hidden="true" data-bar style={{ height: `calc((100% - 1.75rem) * ${length / 100})` }}
                className={`min-h-0.5 w-3/5 max-w-16 shrink-0 rounded-t-sm ${best ? "bg-primary-600 dark:bg-primary-300" : "bg-primary-400 dark:bg-primary-500"}`} />}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Three places for bars: grey while results load, with dashed lines where there are none. */
export function EmptyBars({ loading = false }: { loading?: boolean }) {
  return (
    <div aria-hidden="true" className={`${PLOT} border-b border-neutral-400 dark:border-neutral-500`}>
      {["h-3/5", "h-1/2", "h-2/5"].map((height) => (
        <span key={height} className="flex h-full max-w-40 flex-1 items-end justify-center">
          <span className={`w-3/5 max-w-16 rounded-t-sm ${height} ${loading ? "animate-pulse bg-neutral-200 dark:bg-neutral-700" : "border-[1.5px] border-b-0 border-dashed border-neutral-400 dark:border-neutral-500"}`} />
        </span>
      ))}
    </div>
  );
}
