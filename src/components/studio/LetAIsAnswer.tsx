// "Let the AIs answer": the step that spends money, with the highest
// possible cost in sight, and how far the AIs are (design:
// docs/designs/2026-12-22-papers-and-tests.md, 4). The AI judge runs tab
// keeps every setting of a run.
import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { contributionsApi } from "../../api/contributions";
import { useAuth } from "../../auth/use-auth-hook";
import type { AiRunRequest, ManagedEvaluation } from "../../types/contributions";
import { MAX_PAIRS, OWN_LIMIT_USD, SITE_LIMIT_USD, runBudget } from "../papers/testDefaults";
import { FormFeedback } from "./FormUI";
import { formStyles as s, money } from "./formUtils";

const RUNNING = ["queued", "running", "processing", "cancelling"];

export function LetAIsAnswer({ evaluation, onSettings }: { evaluation: ManagedEvaluation; onSettings: () => void }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const requestId = useRef<string | null>(null);
  const questions = evaluation.dataset_case_count ?? evaluation.question_count;
  const ais = evaluation.model_ids?.length ?? 0;
  const request: AiRunRequest = {
    budget_usd: SITE_LIMIT_USD,
    max_pairs: Math.max(1, Math.min(MAX_PAIRS, questions * ais * (ais - 1) / 2)),
    judge_model_ids: evaluation.judge_model_ids, rubric: evaluation.rubric ?? "",
    reference_mode: evaluation.reference_mode ?? "blind", generate_all_answers: true,
  };
  const runs = useQuery({
    queryKey: ["platform", "studioRuns", currentUser?.id, evaluation.id, "latest"],
    queryFn: () => contributionsApi.runs(evaluation.id),
    refetchInterval: (query) => query.state.data?.some((run) => RUNNING.includes(run.status)) ? 5000 : false,
  });
  const latest = runs.data?.[0];
  const running = Boolean(latest && RUNNING.includes(latest.status));
  // The rest of the page follows the test itself: when all answers are there
  // or the run ends, the next step (grade, invite, results) shows at once.
  const answersIn = Boolean(latest && latest.answer_count === latest.expected_answers);
  const state = latest ? `${latest.id} ${running} ${answersIn}` : null;
  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (seen.current && state && seen.current !== state)
      void queryClient.invalidateQueries({ queryKey: ["platform", "studioEvaluation", currentUser?.id, evaluation.id] });
    seen.current = state;
  }, [currentUser?.id, evaluation.id, queryClient, state]);
  const payer = useQuery({
    queryKey: ["platform", "payer", currentUser?.id, evaluation.id],
    queryFn: () => contributionsApi.payer(evaluation.id), staleTime: 0, retry: false,
  });
  const own = payer.data?.source === "personal";
  const limit = own && payer.data ? Math.min(OWN_LIMIT_USD, Math.max(0.01, payer.data.budget - payer.data.personal_spent)) : SITE_LIMIT_USD;
  const estimate = useQuery({
    queryKey: ["platform", "runEstimate", currentUser?.id, evaluation.id, "all", questions, ais],
    queryFn: () => contributionsApi.estimateRun(evaluation.id, request),
    enabled: runs.isSuccess && !running && latest?.status !== "completed", staleTime: 30_000, retry: false,
  });
  const most = estimate.data && !payer.isPending ? runBudget(estimate.data, evaluation.judge_model_ids ?? [], limit) : null;
  const start = useMutation({
    mutationFn: () => {
      requestId.current ??= crypto.randomUUID();
      return contributionsApi.createRun(evaluation.id, { ...request, budget_usd: most ?? limit, request_id: requestId.current });
    },
    onSuccess: () => {
      requestId.current = null;
      void queryClient.invalidateQueries({ queryKey: ["platform"] });
    },
  });

  if (running && latest)
    return (
      <p role="status" className="flex items-center gap-2 text-sm font-medium">
        <LoaderCircle size={18} aria-hidden="true" className="shrink-0 animate-spin motion-reduce:animate-none" />
        {(latest.answer_count ?? 0) < (latest.expected_answers ?? 0)
          ? t("papers.answers.answering", { done: latest.answer_count ?? 0, total: latest.expected_answers })
          : t("papers.answers.judging", { done: latest.completed_pairs ?? 0, total: latest.total_pairs ?? 0 })}
      </p>
    );
  if (latest?.status === "completed") return null;
  const stopped = latest && ["failed", "cancelled", "budget_exhausted"].includes(latest.status);
  return (
    <div className="space-y-2">
      {stopped && <p role="alert" className="text-sm font-medium leading-6">{t("papers.answers.stopped")} {latest.error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={s.primary} disabled={start.isPending || most === null} onClick={() => start.mutate()}>
          <Bot size={17} aria-hidden="true" />{t(stopped ? "papers.answers.again" : "papers.answers.start")}
        </button>
        <span className="text-sm font-medium">{most !== null ? `${t("papers.answers.most", { cost: money(most) })} ${t(own ? "papers.answers.youPay" : "papers.answers.sitePays")}` : estimate.isFetching || runs.isPending ? t("papers.answers.counting") : ""}</span>
        <button type="button" className={s.quiet} onClick={onSettings}>{t("papers.answers.settings")}</button>
      </div>
      {stopped && <p className="text-sm leading-6">{t("papers.answers.againText")}</p>}
      <FormFeedback error={start.error ?? estimate.error ?? runs.error} />
    </div>
  );
}
