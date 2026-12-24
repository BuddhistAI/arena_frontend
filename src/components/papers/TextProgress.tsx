// How far the correct texts of recordings or page images are, for the owner:
// the count, what is still missing, and the next step.
import { FlaskConical, Type } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { PaperDetail } from "../../types/papers";
import { formStyles as s } from "../studio/formUtils";
import { canTest, testPath } from "./kinds";

export function TextProgress({ paper, adding, onAdd }: { paper: PaperDetail; adding: boolean; onAdd: () => void }) {
  const { t } = useTranslation();
  const practice = paper.practice_count;
  const unclear = paper.unclear_count ?? 0;
  const total = paper.question_count - practice - unclear;
  const done = paper.answered_count;
  const ready = canTest(paper);
  const count = t(practice ? "papers.texts.doneTest" : "papers.texts.done", { done, total });
  return (
    <section aria-label={t("papers.texts.progress")} className={`${s.card} space-y-3`}>
      {total > 0 && (
        <>
          <p className="text-xl font-semibold">{count}</p>
          <div role="progressbar" aria-label={t("papers.texts.progress")} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-valuetext={count}
            className="h-2.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
            <div className="h-full bg-primary-600 dark:bg-primary-400" style={{ width: `${(done / total) * 100}%` }} />
          </div>
        </>
      )}
      {practice > 0 && <p className="text-sm leading-6">{t("papers.texts.practiceCount", { count: practice })}. {t("papers.texts.practiceInfo")}</p>}
      {unclear > 0 && <p className="text-sm leading-6">{t("papers.fix.unclearCount", { count: unclear })}</p>}
      <div className="flex flex-wrap gap-2">
        {!paper.has_key && (
          <button type="button" aria-expanded={adding} className={s.secondary} onClick={onAdd}><Type size={17} aria-hidden="true" />{t("papers.fix.upload")}</button>
        )}
        {ready
          ? <Link to={testPath(paper)} className={s.primary}><FlaskConical size={17} aria-hidden="true" />{t("papers.page.test")}</Link>
          : <button type="button" disabled className={s.secondary}><FlaskConical size={17} aria-hidden="true" />{t("papers.page.test")}</button>}
      </div>
      <p className={`rounded-lg px-3 py-2 text-sm leading-6 ${ready
        ? "bg-green-50 text-green-800 dark:bg-green-950/40 dark:text-green-300"
        : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"}`}>
        {t(ready ? "papers.texts.ready" : total > 0 ? "papers.texts.notReady" : "papers.texts.markTest")}
      </p>
    </section>
  );
}
