// How far people are with grading the AIs' answers, for the owner (design:
// docs/designs/2026-12-24-grade-each-answer.md): the way to the grading page,
// the scores, every note, and who may grade.
import { useQuery } from "@tanstack/react-query";
import { Download, PenLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { papersApi } from "../../api/papers";
import { useAuth } from "../../auth/use-auth-hook";
import { scriptLang } from "../../lib/script";
import type { PaperDetail, PaperGrades } from "../../types/papers";
import { FormFeedback } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";
import { ui } from "../ui/styles";
import { InvitePeople } from "./InvitePeople";
import { download, notesCsv } from "./gradeTable";
import { gradePath } from "./kinds";

const amber = "rounded-lg bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300";

function Notes({ paper, stamp }: { paper: PaperDetail; stamp: number }) {
  const { t } = useTranslation();
  const query = useQuery({ queryKey: ["platform", "grades", "notes", paper.id, stamp], queryFn: () => papersApi.gradeNotes(paper.id), retry: 1 });
  const notes = query.data ?? [];
  const questions = [...new Map(notes.map((grade) => [grade.question, grade.input]))];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{t("papers.grade.notes")}</h3>
        {notes.length > 0 && <button type="button" className={s.secondary} onClick={() => download("grades-and-notes.csv", notesCsv(notes))}><Download size={17} aria-hidden="true" />{t("papers.grade.download")}</button>}
      </div>
      <FormFeedback error={query.error} />
      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
        {questions.map(([question, input]) => (
          <li key={question}>
            <details className="px-4">
              <summary lang={scriptLang(input)} className="min-h-12 cursor-pointer py-3 text-sm font-medium [overflow-wrap:anywhere]">{input}</summary>
              <ul className="space-y-4 pb-4 text-sm leading-6">
                {notes.filter((grade) => grade.question === question).map((grade) => (
                  <li key={`${grade.answer} ${grade.person}`} className="space-y-1">
                    <p className="font-medium">{[t("papers.grade.answer", { letter: grade.answer }), t(`papers.grade.verdicts.${grade.verdict}`), `${grade.score}/100`, grade.person].filter(Boolean).join(" · ")}</p>
                    {grade.marks.map((mark) => (
                      <p key={`${mark.start} ${mark.end} ${mark.note}`} className="border-l-4 border-amber-400 pl-2 [overflow-wrap:anywhere]">
                        <span lang={scriptLang(mark.quote)} className="block text-neutral-600 dark:text-neutral-400">{mark.quote}</span>
                        <span lang={scriptLang(mark.note)} className="block whitespace-pre-line">{mark.note}</span>
                      </p>
                    ))}
                    {grade.note && <p lang={scriptLang(grade.note)} className="whitespace-pre-line [overflow-wrap:anywhere]">{grade.note}</p>}
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Results({ paper, stamp }: { paper: PaperDetail; stamp: number }) {
  const { t, i18n } = useTranslation();
  const query = useQuery({ queryKey: ["platform", "grades", "results", paper.id, stamp], queryFn: () => papersApi.gradeResults(paper.id), retry: 1 });
  const results = query.data;
  const percent = new Intl.NumberFormat(i18n.language, { style: "percent", maximumFractionDigits: 0 });
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">{t("papers.grade.results")}</h3>
      <FormFeedback error={query.error} />
      {results && results.left > 0 && <p className="text-sm leading-6">{t("papers.grade.resultsLeft", { count: results.left })}</p>}
      {results && results.ais.length > 0 && (
        <>
          <p className="text-sm font-medium leading-6">{t("papers.grade.resultsFrom", { count: results.questions })}</p>
          <ol className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
            {results.ais.map((ai) => (
              <li key={ai.name} className="px-4 py-3 text-sm leading-6">
                <p className="flex flex-wrap justify-between gap-x-4">
                  <span className="font-medium [overflow-wrap:anywhere]">{ai.name}</span>
                  <span>{t("papers.grade.average", { score: new Intl.NumberFormat(i18n.language).format(ai.score) })}</span>
                </p>
                <p className="text-neutral-600 dark:text-neutral-400">
                  {(["correct", "partly", "wrong"] as const).map((verdict) => `${t(`papers.grade.verdicts.${verdict}`)} ${percent.format(ai.verdicts[verdict])}`).join(" · ")}
                </p>
                {ai.equal_to_first && <p>{t("papers.fix.equal")}</p>}
              </li>
            ))}
          </ol>
        </>
      )}
      {results && results.not_compared.length > 0 && <p className="text-sm leading-6">{t("papers.grade.notCompared", { names: results.not_compared.join(", ") })}</p>}
    </div>
  );
}

const answered = (grades?: PaperGrades) => grades?.questions.filter((question) => question.answers > 0) ?? [];

export function Grading({ paper }: { paper: PaperDetail }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const query = useQuery({ queryKey: ["platform", "grades", currentUser?.id, paper.id], queryFn: () => papersApi.grades(paper.id), retry: 1 });
  const grades = query.data;
  const questions = answered(grades);
  const done = questions.filter((question) => question.graded_by).length;
  const differ = questions.filter((question) => question.differ).length;
  const mine = questions.filter((question) => question.status === "done").length;
  const begun = questions.some((question) => question.status !== "open" || question.graded_by || question.differ);
  if (grades && !questions.length) return null;
  return (
    <section aria-labelledby="paper-grading" className={`${s.card} space-y-6`}>
      <div className="space-y-3">
        <h2 id="paper-grading" className={ui.h2}>{t("papers.grade.title")}</h2>
        <FormFeedback error={query.error} />
        {grades && (
          <>
            <p className="text-xl font-semibold">{t("papers.grade.ready", { done, total: questions.length })}</p>
            {differ > 0 && <p className={amber}>{t("papers.grade.differ", { count: differ })}</p>}
            <Link to={gradePath(paper.id)} className={s.primary}><PenLine size={17} aria-hidden="true" />{t(mine === questions.length ? "papers.grade.look" : begun ? "papers.fix.continue" : "papers.grade.go")}</Link>
          </>
        )}
      </div>
      {begun && <Results paper={paper} stamp={query.dataUpdatedAt} />}
      {begun && <Notes paper={paper} stamp={query.dataUpdatedAt} />}
      {grades && <InvitePeople title={t("papers.grade.experts")} access={t("papers.grade.expertsAccess")} path={gradePath(paper.id)} people={grades.experts ?? []} queryKey="grades"
        onAdd={(person) => papersApi.addGrader(paper.id, person)} onRemove={(user) => papersApi.removeGrader(paper.id, user)} />}
    </section>
  );
}
