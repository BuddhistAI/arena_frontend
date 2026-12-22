// Exam papers as the questions of an evaluation: which papers to use, for
// administrators, and what the chosen papers bring.
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import { useExamPapers } from "../../hooks/useExamPapers";
import { EXAM_PAPERS, type ExamPaper } from "../../data/testSets";
import { scriptLang } from "../../lib/script";
import { errorText, formStyles as s } from "./formUtils";
import type { InitialInputs } from "./CreationInputs";

export function PaperPicker({ onChoose }: { onChoose: (ids: string[]) => void }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const list = useExamPapers(open);
  const heading = useId();
  const counts = new Map((list.data ?? []).map((item) => [item.paper_id, item.question_count]));
  const groups = new Map<string, ExamPaper[]>();
  for (const paper of EXAM_PAPERS) {
    if (!counts.has(paper.id)) continue;
    const name = (i18n.language === "bo" ? paper.institution_bo || paper.institution : paper.institution)
      || t("studioSetup.papers.noCollege", { lineage: t(`testSets.papers.lineages.${paper.lineage}`, { defaultValue: paper.lineage }) });
    groups.set(name, [...(groups.get(name) ?? []), paper]);
  }
  const toggle = (ids: string[], on: boolean) =>
    setChosen((current) => [...current.filter((id) => !ids.includes(id)), ...(on ? ids : [])]);
  return (
    <details className="group rounded-xl border border-neutral-200 p-3 dark:border-neutral-700" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary id={heading} className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-primary-700 dark:text-primary-300 [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden />{t("studioSetup.papers.use")}
      </summary>
      <div className="space-y-3 pt-2">
        {list.isLoading && <p role="status" className={s.hint}>{t("common.loading")}</p>}
        {list.isError && (
          <div role="alert" className="space-y-2 text-sm"><p>{errorText(list.error)}</p>
            <button type="button" className={s.secondary} onClick={() => void list.refetch()}>{t("testSets.questions.retry")}</button></div>
        )}
        {list.data && groups.size === 0 && <p className={s.hint}>{t("studioSetup.papers.none")}</p>}
        {[...groups].map(([name, papers]) => {
          const ids = papers.map((paper) => paper.id);
          const picked = ids.filter((id) => chosen.includes(id)).length;
          return (
            <fieldset key={name}>
              <legend className="contents">
                <label className="flex min-h-9 items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" className="size-4" checked={picked === ids.length}
                    ref={(box) => { if (box) box.indeterminate = picked > 0 && picked < ids.length; }}
                    onChange={(event) => toggle(ids, event.target.checked)} />
                  {name}
                </label>
              </legend>
              {papers.map((paper) => (
                <label key={paper.id} className="ml-6 flex min-h-9 items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4 shrink-0" checked={chosen.includes(paper.id)} onChange={(event) => toggle([paper.id], event.target.checked)} />
                  <span className="min-w-0">
                    <span lang={scriptLang(paper.title)}>{paper.title || paper.subject || paper.id}</span>{" "}
                    <span className="text-neutral-600 dark:text-neutral-400">{paper.id} · {t("testSets.papers.questions", { count: counts.get(paper.id) })}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          );
        })}
        {groups.size > 0 && (
          <button type="button" className={s.secondary} disabled={!chosen.length}
            onClick={() => onChoose(EXAM_PAPERS.filter((paper) => chosen.includes(paper.id)).map((paper) => paper.id))}>
            {t("studioSetup.papers.add")}
          </button>
        )}
      </div>
    </details>
  );
}

const SHOWN = 3;

/** The questions that the chosen papers bring, and what to know about them. */
export function ChosenPapers({ value }: { value: InitialInputs }) {
  const { t } = useTranslation();
  const papers = value.papers ?? [];
  const rows = value.rows ?? [];
  const unchecked = papers.filter((paper) => !paper.checked).map((paper) => paper.id);
  return (
    <div className="space-y-2 text-sm">
      <p role="status" className="font-semibold">
        {t("testSets.papers.questions", { count: rows.length })} · {t("testSets.papers.count", { count: papers.length })}
      </p>
      <p className={s.hint}>{papers.map((paper) => paper.id).join(", ")}</p>
      <ol className="list-decimal space-y-1 pl-5">
        {rows.slice(0, SHOWN).map((row) => <li key={row.input} lang={scriptLang(row.input)} className="line-clamp-2 leading-7">{row.input}</li>)}
      </ol>
      {rows.length > SHOWN && <p className={s.hint}>{t("studioSetup.papers.more", { count: rows.length - SHOWN })}</p>}
      {unchecked.length > 0 && <p>{t("studioSetup.papers.unchecked", { papers: unchecked.join(", ") })}</p>}
      {Boolean(value.repeated) && <p>{t("studioSetup.papers.repeated", { count: value.repeated })}</p>}
      <p className={s.hint}>{t("studioSetup.papers.private")}</p>
    </div>
  );
}
