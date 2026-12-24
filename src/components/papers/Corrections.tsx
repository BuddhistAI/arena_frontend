// How far people are with correcting the drafts, for the owner (design:
// docs/designs/2026-12-24-correct-the-drafts.md): the way to the correction
// page, the writing rules, who checks, the early ranking, and the step that
// makes the finished texts the correct ones.
import { useId, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookCheck, PenLine, UserPlus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { papersApi } from "../../api/papers";
import { useAuth } from "../../auth/use-auth-hook";
import { scriptLang } from "../../lib/script";
import type { PaperDetail, PaperTexts } from "../../types/papers";
import { FormFeedback } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";
import { ui } from "../ui/styles";
import { correctPath } from "./kinds";

const amber = "rounded-lg bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300";
const finished = ({ status }: PaperTexts["files"][number]) => status === "done" || status === "unclear";

function Rules({ paper }: { paper: PaperDetail }) {
  const { t } = useTranslation();
  const id = useId();
  const queryClient = useQueryClient();
  const [rules, setRules] = useState(paper.writing_rules ?? "");
  const save = useMutation({
    mutationFn: () => papersApi.change(paper.id, { writing_rules: rules.trim() }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["platform"] }),
  });
  return (
    <form className="space-y-3" onSubmit={(event: FormEvent) => { event.preventDefault(); save.mutate(); }}>
      <label htmlFor={`${id}-rules`} className={s.label}>{t("papers.fix.rules")}</label>
      {!paper.writing_rules && <p className={amber}>{t("papers.fix.rulesNone")}</p>}
      <textarea id={`${id}-rules`} rows={4} maxLength={5000} lang={scriptLang(rules)} placeholder={t("papers.fix.rulesHint")}
        className={s.input} value={rules} onChange={(event) => { setRules(event.target.value); save.reset(); }} />
      <FormFeedback error={save.error} success={save.isSuccess ? t("papers.page.saved2") : undefined} />
      <button type="submit" className={s.secondary} disabled={save.isPending || rules.trim() === (paper.writing_rules ?? "")}>{t("papers.fix.rulesSave")}</button>
    </form>
  );
}

function Checkers({ paper, texts }: { paper: PaperDetail; texts: PaperTexts }) {
  const { t } = useTranslation();
  const id = useId();
  const queryClient = useQueryClient();
  const [person, setPerson] = useState("");
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["platform", "texts"] });
  const add = useMutation({ mutationFn: () => papersApi.addChecker(paper.id, person.trim()), onSuccess: () => { setPerson(""); refresh(); } });
  const remove = useMutation({ mutationFn: (user: string) => papersApi.removeChecker(paper.id, user), onSuccess: refresh });
  const link = `${window.location.origin}${correctPath(paper.id)}`;
  return (
    <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (person.trim()) add.mutate(); }}>
      <h3 className="font-semibold">{t("papers.fix.checkers")}</h3>
      <p className="text-sm leading-6">{t("papers.fix.checkersAccess")} <span className="font-medium [overflow-wrap:anywhere]">{link}</span></p>
      {(texts.checkers?.length ?? 0) > 0 && (
        <ul className="flex flex-wrap gap-2">
          {texts.checkers!.map((checker) => (
            <li key={checker.user_id} className="inline-flex items-center rounded-lg border border-neutral-200 pl-3 text-sm dark:border-neutral-700">
              {checker.username}
              <button type="button" className={s.quiet} disabled={remove.isPending} aria-label={t("papers.fix.removePerson", { name: checker.username })}
                onClick={() => remove.mutate(checker.user_id)}><X size={16} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
      <div>
        <label htmlFor={`${id}-person`} className={s.label}>{t("papers.fix.person")}</label>
        <div className="flex flex-wrap gap-2">
          <input id={`${id}-person`} className={`${s.input} max-w-sm flex-1`} maxLength={320} value={person} onChange={(event) => setPerson(event.target.value)} />
          <button type="submit" className={s.secondary} disabled={add.isPending || !person.trim()}><UserPlus size={17} aria-hidden="true" />{t("papers.fix.addPerson")}</button>
        </div>
      </div>
      <FormFeedback error={add.error ?? remove.error} />
    </form>
  );
}

function Ranking({ paper, texts }: { paper: PaperDetail; texts: PaperTexts }) {
  const { t, i18n } = useTranslation();
  const count = texts.files.filter(finished).length;
  const query = useQuery({
    // Asked again when another text is finished or changed.
    queryKey: ["platform", "texts", "ranking", paper.id, paper.version, count], queryFn: () => papersApi.ranking(paper.id), retry: 1,
  });
  const ranking = query.data;
  const percent = new Intl.NumberFormat(i18n.language, { style: "percent", maximumFractionDigits: 1 });
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">{t("papers.fix.ranking")}</h3>
      <FormFeedback error={query.error} />
      {ranking && ranking.left > 0 && <p className="text-sm leading-6">{t("papers.fix.rankingLeft", { count: ranking.left })}</p>}
      {ranking && ranking.left === 0 && ranking.ais.length === 0 && <p className="text-sm leading-6">{t("papers.fix.noRanking")}</p>}
      {ranking && ranking.ais.length > 0 && (
        <>
          <p className="text-sm font-medium leading-6">{t("papers.fix.rankingFiles", { count: ranking.files })}</p>
          <ol className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
            {ranking.ais.map((ai) => (
              <li key={ai.name} className="px-4 py-3 text-sm leading-6">
                <p className="flex flex-wrap justify-between gap-x-4">
                  <span className="font-medium [overflow-wrap:anywhere]">{ai.name}</span>
                  <span>{t("papers.fix.errors", { rate: percent.format(ai.errors) })}</span>
                </p>
                {ai.equal_to_first && <p>{t("papers.fix.equal")}</p>}
                {ai.mistakes.map((mistake) => (
                  <p key={`${mistake.wrote} ${mistake.correct}`} className="text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-400">
                    {t(!mistake.wrote ? "papers.fix.mistakeMissing" : !mistake.correct ? "papers.fix.mistakeExtra" : "papers.fix.mistake", { ...mistake })}
                  </p>
                ))}
              </li>
            ))}
          </ol>
        </>
      )}
      {ranking && ranking.not_compared.length > 0 && <p className="text-sm leading-6">{t("papers.fix.notCompared", { names: ranking.not_compared.join(", ") })}</p>}
    </div>
  );
}

export function Corrections({ paper }: { paper: PaperDetail }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["platform", "texts", currentUser?.id, paper.id, paper.version], queryFn: () => papersApi.texts(paper.id), retry: 1 });
  const publish = useMutation({
    mutationFn: () => papersApi.publishTexts(paper.id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["platform"] }),
  });
  const texts = query.data;
  const done = texts?.files.filter(finished).length ?? 0;
  const differ = texts?.files.filter((file) => file.check === "differs").length ?? 0;
  const begun = texts?.files.some((file) => file.status !== "open");
  const waiting = texts?.to_publish ?? 0;
  return (
    <section aria-labelledby="paper-corrections" className={`${s.card} space-y-6`}>
      <div className="space-y-3">
        <h2 id="paper-corrections" className={ui.h2}>{t("papers.fix.title")}</h2>
        <FormFeedback error={query.error ?? publish.error} success={publish.isSuccess && !waiting ? t("papers.fix.published") : undefined} />
        {texts && (
          <>
            <p className="text-xl font-semibold">{t("papers.fix.ready", { done, total: texts.files.length })}</p>
            {differ > 0 && <p className={amber}>{t("papers.fix.differ", { count: differ })}</p>}
            <div className="flex flex-wrap gap-2">
              <Link to={correctPath(paper.id)} className={waiting ? s.secondary : s.primary}>
                <PenLine size={17} aria-hidden="true" />{t(done === texts.files.length && !differ ? "papers.fix.look" : begun ? "papers.fix.continue" : "papers.fix.go")}
              </Link>
              {waiting > 0 && (
                <button type="button" className={s.primary} disabled={publish.isPending} onClick={() => publish.mutate()}>
                  <BookCheck size={17} aria-hidden="true" />{t("papers.fix.publish", { count: waiting })}
                </button>
              )}
            </div>
          </>
        )}
      </div>
      <Rules paper={paper} />
      {texts && done > 0 && <Ranking paper={paper} texts={texts} />}
      {texts && <Checkers paper={paper} texts={texts} />}
    </section>
  );
}
