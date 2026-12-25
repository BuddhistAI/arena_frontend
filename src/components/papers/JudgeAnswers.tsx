// An AI judge for single answers, for the owner (design:
// docs/designs/2026-12-25-ai-judge.md): try it on answers that people graded,
// look at how well it agrees with them, and only then use it.
import { useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Gavel, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { papersApi } from "../../api/papers";
import { useAuth } from "../../auth/use-auth-hook";
import { scriptLang } from "../../lib/script";
import type { JudgePurpose, PaperDetail, PaperJudge } from "../../types/papers";
import { FormFeedback } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";
import { ui } from "../ui/styles";
import { AskAI, RunState } from "./AskAI";
import { atWork } from "./atWork";
import { Ranking } from "./Ranking";

const amber = "rounded-lg bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300";

function Agreement({ judge }: { judge: NonNullable<PaperJudge["judge"]> }) {
  const { t, i18n } = useTranslation();
  const { agreement, between_people: people } = judge;
  if (!agreement.answers && !agreement.people_differ) return null;
  const percent = (part: number, all: number) => new Intl.NumberFormat(i18n.language, { style: "percent", maximumFractionDigits: 0 }).format(part / all);
  return (
    <div className="space-y-3 text-sm leading-6">
      {agreement.answers > 0 && <p className="text-xl font-semibold">{t("papers.judge.same", { percent: percent(agreement.same, agreement.answers), same: agreement.same, total: agreement.answers })}</p>}
      <ul className="space-y-1">
        {people.pairs > 0 && <li>{t("papers.judge.people", { percent: percent(people.same, people.pairs), same: people.same, total: people.pairs })}</li>}
        {agreement.score_difference !== null && <li>{t("papers.judge.scores", { points: new Intl.NumberFormat(i18n.language).format(agreement.score_difference) })}</li>}
        {agreement.milder + agreement.stricter > 0 && <li>{t("papers.judge.direction", { milder: agreement.milder, stricter: agreement.stricter })}</li>}
        {agreement.people_differ > 0 && <li>{t("papers.judge.peopleDiffer", { count: agreement.people_differ })}</li>}
      </ul>
      {agreement.false_correct > 0 && <p className={amber}>{t("papers.judge.falseCorrect", { count: agreement.false_correct })}</p>}
      <p>{t("papers.judge.caution")}</p>
      {agreement.differences.length > 0 && (
        <details className="rounded-xl border border-neutral-200 px-4 dark:border-neutral-700">
          <summary className="min-h-12 cursor-pointer py-3 font-medium">{t("papers.judge.differences", { count: agreement.differences.length })}</summary>
          <ul className="space-y-5 pb-4">
            {agreement.differences.map((entry) => (
              <li key={`${entry.question} ${entry.answer}`} className="space-y-1 [overflow-wrap:anywhere]">
                <p lang={scriptLang(entry.input)} className="font-medium">{entry.input}</p>
                <p lang={scriptLang(entry.text)} className="line-clamp-6 whitespace-pre-line border-l-4 border-neutral-300 pl-2 text-neutral-600 dark:border-neutral-600 dark:text-neutral-400">{entry.text}</p>
                <p>{t("papers.judge.saidPeople", { verdict: t(`papers.grade.verdicts.${entry.people}`), score: entry.people_score })}</p>
                <p>{t("papers.judge.saidJudge", { verdict: t(`papers.grade.verdicts.${entry.judge}`), score: entry.judge_score })} <span lang={scriptLang(entry.reason)}>{entry.reason}</span></p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export function JudgeAnswers({ paper }: { paper: PaperDetail }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const id = useId();
  const [open, setOpen] = useState<JudgePurpose | null>(null);
  const [withKey, setWithKey] = useState(false);
  const query = useQuery({
    // Grades of people change the agreement, so it is read again with them.
    queryKey: ["platform", "grades", "judge", currentUser?.id, paper.id, paper.version], queryFn: () => papersApi.judge(paper.id), retry: 1,
    refetchInterval: ({ state }) => atWork(state.data?.run) ? 3000 : false,
  });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["platform", "grades"] });
  const turnOn = useMutation({
    mutationFn: ({ same, answers }: { same: number; answers: number }) => papersApi.useJudge(paper.id, { same, answers }),
    onSettled: refresh,
  });
  const data = query.data;
  const judge = data?.judge;
  // Before people have graded enough there is nothing to compare a judge with.
  if (data && !judge && data.to_grade_first > 0) return null;
  const busy = atWork(data?.run);
  const canTry = data && !data.to_grade_first;
  const results = judge?.results;
  const close = () => { setOpen(null); refresh(); };
  return (
    <section aria-labelledby="paper-judge" className={`${s.card} space-y-4`}>
      <h2 id="paper-judge" className={ui.h2}>{t("papers.judge.title")}</h2>
      <FormFeedback error={query.error ?? turnOn.error} />
      {data && (
        <>
          {!judge && <p className="text-sm leading-6">{t("papers.judge.intro")}</p>}
          {judge && (
            <p className="text-sm font-medium leading-6 [overflow-wrap:anywhere]">
              {t(judge.used ? "papers.judge.used" : "papers.judge.tried", { name: judge.name })} {t(judge.with_key ? "papers.judge.hasKey" : "papers.judge.noKey")}
            </p>
          )}
          {judge?.stale && <p className={amber}>{t("papers.judge.stale")}</p>}
          <RunState run={data.run} onStop={() => papersApi.stopJudge(paper.id).then(refresh)} />
          {judge && !judge.stale && <Agreement judge={judge} />}
          {results && (
            <div className="space-y-3">
              <h3 className="font-semibold">{t("papers.judge.results")}</h3>
              {results.ais.length > 0
                ? <><p className="text-sm font-medium leading-6 [overflow-wrap:anywhere]">{t("papers.judge.resultsFrom", { name: judge.name, count: results.questions })}</p><Ranking ais={results.ais} /></>
                : <p className="text-sm leading-6">{t("papers.judge.noResults")}</p>}
              {results.ais.length > 0 && judge.own_answers && <p className={amber}>{t("papers.judge.own")}</p>}
              {results.not_compared.length > 0 && <p className="text-sm leading-6">{t("papers.grade.notCompared", { names: results.not_compared.join(", ") })}</p>}
            </div>
          )}
          {open && !busy ? (
            <div className="space-y-4">
              {open === "trial" && data.has_key && (
                <label htmlFor={`${id}-key`} className="flex min-h-11 items-center gap-3 text-sm leading-6">
                  <input id={`${id}-key`} type="checkbox" className="size-5 shrink-0" checked={withKey} onChange={(event) => setWithKey(event.target.checked)} />{t("papers.judge.giveKey")}
                </label>
              )}
              <AskAI key={`${open} ${withKey}`} name={["judge", paper.id, open, withKey, judge?.left ?? 0, judge?.trial_left ?? 0]} options={() => papersApi.judgeOptions(paper.id, open, withKey)}
                count={(count) => t(`papers.judge.count.${open}`, { count })} action={t(`papers.judge.do.${open}`)}
                sent={t((open === "trial" ? withKey : judge?.with_key) ? "papers.judge.sentWithKey" : "papers.judge.sent")}
                onStart={(body) => papersApi.startJudge(paper.id, { ...body, purpose: open, with_key: open === "trial" && withKey })} onDone={close} onClose={() => setOpen(null)}>
                {open === "trial" && !data.has_help && <p className={amber}>{t("papers.judge.noHelp")}</p>}
              </AskAI>
            </div>
          ) : !busy && (
            <div className="flex flex-wrap gap-2">
              {judge?.can_use && <button type="button" className={s.primary} disabled={turnOn.isPending} onClick={() => turnOn.mutate(judge.agreement)}><Check size={17} aria-hidden="true" />{t("papers.judge.use")}</button>}
              {judge?.used && judge.left > 0 && <button type="button" className={s.primary} onClick={() => setOpen("judge")}><Gavel size={17} aria-hidden="true" />{t("papers.judge.grade", { count: judge.left })}</button>}
              {canTry && <button type="button" className={judge && !judge.stale ? s.secondary : s.primary} onClick={() => setOpen("trial")}>{judge ? <RefreshCw size={17} aria-hidden="true" /> : <Gavel size={17} aria-hidden="true" />}{t(judge ? "papers.judge.again" : "papers.judge.do.trial")}</button>}
            </div>
          )}
        </>
      )}
    </section>
  );
}
