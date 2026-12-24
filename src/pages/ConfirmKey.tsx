// People confirm the correct answers, one question at a time, at
// /tests/paper/:id/key (design: docs/designs/2026-12-25-make-the-answer-key.md).
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ArenaRequestError } from "../api/arenaRequest";
import { papersApi } from "../api/papers";
import { useAuth } from "../auth/use-auth-hook";
import { KeyEditor } from "../components/papers/KeyEditor";
import { gradePath, paperPath } from "../components/papers/kinds";
import { QuestionWalk } from "../components/papers/QuestionWalk";
import { EmptyState, PageHeading, PlatformPage, QueryState } from "../components/platform/PlatformUI";
import { SignInNotice } from "../components/studio/FormUI";
import { formStyles as s } from "../components/studio/formUtils";
import type { PaperKey } from "../types/papers";

function Question({ id, question, round, owner, onDone, onReload }: { id: string; question: string; round: number; owner: boolean; onDone: () => void; onReload: () => void }) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ["platform", "keyItem", currentUser?.id, id, question, round];
  const item = useQuery({ queryKey, queryFn: () => papersApi.keyItem(id, question), gcTime: 0, staleTime: Infinity, retry: 1 });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["platform", "key"] });
  return (
    <QueryState loading={item.isPending} error={item.error} onRetry={() => void item.refetch()}>
      {item.data && <KeyEditor paperId={id} item={item.data} owner={owner} onReload={() => { refresh(); onReload(); }}
        onSaved={(saved) => {
          queryClient.setQueryData(queryKey, saved);
          refresh();
          if (saved.answers.every((answer) => answer.status === "confirmed")) onDone();
        }} />}
    </QueryState>
  );
}

function Work({ id, paperKey }: { id: string; paperKey: PaperKey }) {
  const { t } = useTranslation();
  return (
    <QuestionWalk questions={paperKey.questions} left={(question) => question.status === "proposed"} status={(question) => t(`papers.key.status.${question.status}`)}
      allDone={t(paperKey.role === "owner" ? "papers.key.allDone" : "papers.key.allDoneExpert")}>
      {({ question, round, next, reload }) => <Question key={question.id} id={id} question={question.id} round={round} owner={paperKey.role === "owner"} onDone={next} onReload={reload} />}
    </QuestionWalk>
  );
}

export default function ConfirmKey() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { isAuthenticated, isLoading, currentUser } = useAuth();
  const query = useQuery({
    queryKey: ["platform", "key", currentUser?.id, id], queryFn: () => papersApi.key(id), enabled: Boolean(currentUser?.id), retry: 1,
  });
  const data = query.data;
  const missing = query.error instanceof ArenaRequestError && query.error.status === 404;
  if (!isLoading && !isAuthenticated) return <PlatformPage><PageHeading title={t("papers.key.title")} /><SignInNotice title={t("papers.key.signIn")} /></PlatformPage>;
  return (
    <PlatformPage>
      {data && <Link to={data.role === "owner" ? paperPath(id) : gradePath(id)} className={`${s.quiet} -ml-3`}><ArrowLeft size={16} aria-hidden="true" />{t(data.role === "owner" ? "papers.fix.back" : "papers.grade.title")}</Link>}
      {missing ? <EmptyState title={t("papers.page.missing")} /> : (
        <QueryState loading={query.isPending} error={data ? null : query.error} onRetry={() => void query.refetch()}>
          {data && (
            <>
              <PageHeading title={data.name} />
              {data.questions.length ? <Work key={id} id={id} paperKey={data} /> : <EmptyState title={t("papers.key.gradeFirst")} />}
            </>
          )}
        </QueryState>
      )}
    </PlatformPage>
  );
}
