// People confirm the multiple-choice questions, one open question at a time, at
// /tests/paper/:id/choices (design: docs/designs/2026-12-25-multiple-choice.md).
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ArenaRequestError } from "../api/arenaRequest";
import { papersApi } from "../api/papers";
import { useAuth } from "../auth/use-auth-hook";
import { ChoicesEditor } from "../components/papers/ChoicesEditor";
import { gradePath, paperPath } from "../components/papers/kinds";
import { QuestionWalk } from "../components/papers/QuestionWalk";
import { EmptyState, PageHeading, PlatformPage, QueryState } from "../components/platform/PlatformUI";
import { SignInNotice } from "../components/studio/FormUI";
import { formStyles as s } from "../components/studio/formUtils";
import type { PaperChoices } from "../types/papers";

function Question({ id, question, round, owner, onDone, onReload }: { id: string; question: string; round: number; owner: boolean; onDone: () => void; onReload: () => void }) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ["platform", "choicesItem", currentUser?.id, id, question, round];
  const item = useQuery({ queryKey, queryFn: () => papersApi.choicesItem(id, question), gcTime: 0, staleTime: Infinity, retry: 1 });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["platform", "choices"] });
  return (
    <QueryState loading={item.isPending} error={item.error} onRetry={() => void item.refetch()}>
      {item.data && <ChoicesEditor paperId={id} item={item.data} owner={owner} onReload={() => { refresh(); onReload(); }}
        onSaved={(saved) => {
          queryClient.setQueryData(queryKey, saved);
          refresh();
          if (saved.questions.every((entry) => entry.status === "confirmed")) onDone();
        }} />}
    </QueryState>
  );
}

function Work({ id, state }: { id: string; state: PaperChoices }) {
  const { t } = useTranslation();
  return (
    <QuestionWalk questions={state.questions} left={(question) => question.status === "proposed"} status={(question) => t(`papers.key.status.${question.status}`)}
      allDone={t(state.role === "owner" ? "papers.choices.allDone" : "papers.choices.allDoneExpert")}>
      {({ question, round, next, reload }) => <Question key={question.id} id={id} question={question.id} round={round} owner={state.role === "owner"} onDone={next} onReload={reload} />}
    </QuestionWalk>
  );
}

export default function ConfirmChoices() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { isAuthenticated, isLoading, currentUser } = useAuth();
  const query = useQuery({
    queryKey: ["platform", "choices", currentUser?.id, id], queryFn: () => papersApi.choices(id), enabled: Boolean(currentUser?.id), retry: 1,
  });
  const data = query.data;
  const missing = query.error instanceof ArenaRequestError && query.error.status === 404;
  if (!isLoading && !isAuthenticated) return <PlatformPage><PageHeading title={t("papers.choices.title")} /><SignInNotice title={t("papers.choices.signIn")} /></PlatformPage>;
  return (
    <PlatformPage>
      {data && <Link to={data.role === "owner" ? paperPath(id) : gradePath(id)} className={`${s.quiet} -ml-3`}><ArrowLeft size={16} aria-hidden="true" />{t(data.role === "owner" ? "papers.fix.back" : "papers.grade.title")}</Link>}
      {missing ? <EmptyState title={t("papers.page.missing")} /> : (
        <QueryState loading={query.isPending} error={data ? null : query.error} onRetry={() => void query.refetch()}>
          {data && (
            <>
              <PageHeading title={data.name} />
              {data.questions.length ? <Work key={id} id={id} state={data} /> : <EmptyState title={t("papers.choices.none")} />}
            </>
          )}
        </QueryState>
      )}
    </PlatformPage>
  );
}
