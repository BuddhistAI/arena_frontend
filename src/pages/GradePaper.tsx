// The owner and invited experts grade the AIs' answers, one question at a
// time, at /tests/paper/:id/grade (design: docs/designs/2026-12-24-grade-each-answer.md).
import { useCallback, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArenaRequestError } from "../api/arenaRequest";
import { papersApi } from "../api/papers";
import { useAuth } from "../auth/use-auth-hook";
import { GradeAnswers } from "../components/papers/GradeAnswers";
import { paperPath } from "../components/papers/kinds";
import type { Flush } from "../components/papers/TextEditor";
import { EmptyState, PageHeading, PlatformPage, QueryState } from "../components/platform/PlatformUI";
import { FormFeedback, SignInNotice } from "../components/studio/FormUI";
import { formStyles as s } from "../components/studio/formUtils";
import { ui } from "../components/ui/styles";
import { scriptLang } from "../lib/script";
import type { PaperGrades } from "../types/papers";

function Work({ id, grades }: { id: string; grades: PaperGrades }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [round, setRound] = useState(0);
  const [finished, setFinished] = useState(false);
  const flush = useRef<Flush | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const questions = grades.questions.filter((question) => question.answers > 0);
  // Chosen once: the page must not jump when the list is read again.
  const [first] = useState(() => (questions.find((question) => question.status !== "done") ?? questions[0]).id);
  const asked = params.get("question");
  const current = questions.some((question) => question.id === asked) ? asked! : first;
  const place = questions.findIndex((question) => question.id === current);
  const item = useQuery({
    queryKey: ["platform", "gradeItem", currentUser?.id, id, current, round], queryFn: () => papersApi.gradeItem(id, current),
    gcTime: 0, staleTime: Infinity, retry: 1,
  });
  const refresh = useCallback(() => void queryClient.invalidateQueries({ queryKey: ["platform", "grades"] }), [queryClient]);
  const show = (question: string) => {
    setFinished(false);
    setRound((count) => count + 1);
    setParams({ question }, { replace: true });
    top.current?.focus();
    top.current?.scrollIntoView?.({ block: "start" });
  };
  const go = async (question: string) => { if (question !== current && (await flush.current?.()) !== false) show(question); };
  const next = () => {
    const later = [...questions.slice(place + 1), ...questions.slice(0, place)].find((question) => question.status !== "done");
    if (later) show(later.id);
    else { setFinished(true); top.current?.scrollIntoView?.({ block: "start" }); }
  };
  const question = questions[place];
  return (
    <div className="space-y-5">
      {finished && <FormFeedback success={t("papers.grade.allDone")} />}
      {grades.role === "expert" && <p className="text-sm leading-6">{t("papers.grade.seen")}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={ui.muted}>{t("papers.grade.place", { place: place + 1, total: questions.length })}</p>
        <div className="flex gap-2">
          <button type="button" className={s.secondary} aria-label={t("papers.fix.previous")} disabled={place === 0} onClick={() => void go(questions[place - 1].id)}><ArrowLeft size={17} aria-hidden="true" /></button>
          <button type="button" className={s.secondary} aria-label={t("papers.fix.next")} disabled={place === questions.length - 1} onClick={() => void go(questions[place + 1].id)}><ArrowRight size={17} aria-hidden="true" /></button>
        </div>
      </div>
      <h2 ref={top} tabIndex={-1} lang={scriptLang(question.input)} className="scroll-mt-4 whitespace-pre-line text-lg font-semibold leading-8 outline-none [overflow-wrap:anywhere]">{question.input}</h2>
      <QueryState loading={item.isPending} error={item.error} onRetry={() => void item.refetch()}>
        {item.data && <GradeAnswers key={`${current} ${round}`} paperId={id} item={item.data} flush={flush} onSaved={refresh} onDone={next}
          onReload={() => { refresh(); setRound((count) => count + 1); }} />}
      </QueryState>
      <details className={`${ui.card} px-4`}>
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">{t("papers.grade.questions")}</summary>
        <ol className="divide-y divide-neutral-200 pb-2 dark:divide-neutral-700">
          {questions.map((entry) => (
            <li key={entry.id}>
              <button type="button" aria-current={entry.id === current ? "true" : undefined} onClick={() => void go(entry.id)}
                className="flex min-h-11 w-full items-center justify-between gap-x-4 py-2 text-left text-sm aria-[current]:font-semibold">
                <span lang={scriptLang(entry.input)} className="line-clamp-2 [overflow-wrap:anywhere]">{entry.input}</span>
                <span className="shrink-0 text-neutral-600 dark:text-neutral-400">{t(`papers.fix.status.${entry.status}`)}</span>
              </button>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}

export default function GradePaper() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { isAuthenticated, isLoading, currentUser } = useAuth();
  const query = useQuery({
    queryKey: ["platform", "grades", currentUser?.id, id], queryFn: () => papersApi.grades(id), enabled: Boolean(currentUser?.id), retry: 1,
  });
  const grades = query.data;
  const missing = query.error instanceof ArenaRequestError && query.error.status === 404;
  if (!isLoading && !isAuthenticated) return <PlatformPage><PageHeading title={t("papers.grade.title")} /><SignInNotice title={t("papers.grade.signIn")} /></PlatformPage>;
  return (
    <PlatformPage>
      {grades?.role === "owner" && <Link to={paperPath(id)} className={`${s.quiet} -ml-3`}><ArrowLeft size={16} aria-hidden="true" />{t("papers.fix.back")}</Link>}
      {missing ? <EmptyState title={t("papers.page.missing")} /> : (
        <QueryState loading={query.isPending} error={grades ? null : query.error} onRetry={() => void query.refetch()}>
          {grades && (
            <>
              <PageHeading title={grades.name} />
              {grades.questions.some((question) => question.answers > 0) ? <Work key={id} id={id} grades={grades} /> : <EmptyState title={t("papers.grade.nothing")} />}
            </>
          )}
        </QueryState>
      )}
    </PlatformPage>
  );
}
