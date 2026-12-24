// The owner and invited experts grade the AIs' answers, one question at a
// time, at /tests/paper/:id/grade (design: docs/designs/2026-12-24-grade-each-answer.md).
import { useCallback, type RefObject } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ArenaRequestError } from "../api/arenaRequest";
import { papersApi } from "../api/papers";
import { useAuth } from "../auth/use-auth-hook";
import { GradeAnswers } from "../components/papers/GradeAnswers";
import { keyPath, paperPath } from "../components/papers/kinds";
import { QuestionWalk } from "../components/papers/QuestionWalk";
import type { Flush } from "../components/papers/TextEditor";
import { EmptyState, PageHeading, PlatformPage, QueryState } from "../components/platform/PlatformUI";
import { SignInNotice } from "../components/studio/FormUI";
import { formStyles as s } from "../components/studio/formUtils";
import type { PaperGrades } from "../types/papers";

function Question({ id, question, round, flush, onDone, onReload }: {
  id: string; question: string; round: number; flush: RefObject<Flush | null>; onDone: () => void; onReload: () => void;
}) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const item = useQuery({
    queryKey: ["platform", "gradeItem", currentUser?.id, id, question, round], queryFn: () => papersApi.gradeItem(id, question),
    gcTime: 0, staleTime: Infinity, retry: 1,
  });
  const refresh = useCallback(() => void queryClient.invalidateQueries({ queryKey: ["platform", "grades"] }), [queryClient]);
  return (
    <QueryState loading={item.isPending} error={item.error} onRetry={() => void item.refetch()}>
      {item.data && <GradeAnswers key={`${question} ${round}`} paperId={id} item={item.data} flush={flush} onSaved={refresh} onDone={onDone}
        onReload={() => { refresh(); onReload(); }} />}
    </QueryState>
  );
}

function Work({ id, grades }: { id: string; grades: PaperGrades }) {
  const { t } = useTranslation();
  return (
    <QuestionWalk questions={grades.questions.filter((question) => question.answers > 0)} left={(question) => question.status !== "done"}
      status={(question) => t(`papers.fix.status.${question.status}`)} allDone={t("papers.grade.allDone")}
      intro={grades.role === "expert" && <p className="text-sm leading-6">{t("papers.grade.seen")} {t("papers.key.expertNext")} <Link to={keyPath(id)} className="font-medium underline">{t("papers.key.title")}</Link></p>}>
      {({ question, round, flush, next, reload }) => <Question id={id} question={question.id} round={round} flush={flush} onDone={next} onReload={reload} />}
    </QuestionWalk>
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
