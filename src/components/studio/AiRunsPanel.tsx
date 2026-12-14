import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronDown, Cpu, Square, Timer } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { contributionsApi } from "../../api/contributions";
import { useAuth } from "../../auth/use-auth-hook";
import type {
  AiEvaluationRun,
  ManagedEvaluation,
} from "../../types/contributions";
import { EmptyState, QueryState } from "../platform/PlatformUI";
import { FormFeedback } from "./FormUI";
import { formStyles, formatDate, money } from "./formUtils";
import AiRunLauncher from "./AiRunLauncher";

const running = (run: AiEvaluationRun) =>
  ["queued", "running", "processing", "cancelling"].includes(run.status);
const statusLabel = (status: string) =>
  ({
    queued: "Queued",
    running: "Running",
    processing: "Running",
    completed: "Completed",
    failed: "Failed",
    cancelled: "Cancelled",
    cancelling: "Cancelling",
    budget_exhausted: "Budget limit reached",
  })[status] || status.replace(/_/g, " ");

function RunDetail({
  runId,
  evaluationId,
}: {
  runId: string;
  evaluationId: string;
}) {
  const { currentUser, isAuthenticated } = useAuth();
  const detail = useQuery({
    queryKey: ["platform", "runDetail", currentUser?.id, runId],
    queryFn: () => contributionsApi.run(runId, isAuthenticated),
    refetchInterval: (query) =>
      query.state.data && running(query.state.data) ? 5000 : false,
    retry: 1,
  });
  return (
    <QueryState
      loading={detail.isLoading}
      error={detail.error}
      onRetry={() => void detail.refetch()}
    >
      {detail.data && (
        <div className="mt-4 space-y-4 border-t border-neutral-200 pt-4 dark:border-neutral-700">
          <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-neutral-500">Test-set version</dt>
              <dd>{detail.data.dataset_version ?? "Not reported"}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Criteria version</dt>
              <dd className="break-all">
                {detail.data.rubric_version ?? "Not reported"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-neutral-500">AI judges</dt>
              <dd className="mt-1 break-words">
                {detail.data.judge_model_ids?.join(" · ") || "Not reported"}
              </dd>
            </div>
          </dl>
          {detail.data.rubric && (
            <details>
              <summary className="cursor-pointer text-sm font-medium text-primary-700 dark:text-primary-300">
                Judging criteria
              </summary>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                {detail.data.rubric}
              </p>
            </details>
          )}
          <h4 className="text-sm font-semibold">Recorded comparisons</h4>
          {detail.data.details_withheld ? (
            <p className="rounded-lg bg-neutral-50 p-3 text-sm leading-6 text-neutral-500 dark:bg-neutral-800">
              Detailed comparisons are shared with this evaluation’s team. Its
              ranking and run totals are public.
            </p>
          ) : detail.data.comparisons?.length ? (
            <ol className="space-y-3">
              {detail.data.comparisons.map((comparison, comparisonIndex) => (
                <li
                  key={comparison.id}
                  className="rounded-lg border border-neutral-200 p-3.5 dark:border-neutral-700"
                >
                  <details>
                    <summary className="cursor-pointer text-sm leading-6">
                      <span className="font-medium">
                        Comparison {comparisonIndex + 1}
                      </span>
                      <span className="ml-2 text-neutral-500">
                        {statusLabel(comparison.status)}
                      </span>
                    </summary>
                    <div className="mt-4 space-y-4">
                      <div>
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                          Input
                        </p>
                        <p className="whitespace-pre-wrap break-words text-sm leading-6">
                          {comparison.input_text}
                        </p>
                      </div>
                      <div className="grid gap-3 lg:grid-cols-2">
                        {(
                          [
                            ["A", comparison.model_a, comparison.output_a, comparison.usage_a],
                            ["B", comparison.model_b, comparison.output_b, comparison.usage_b],
                          ] as const
                        ).map(([label, model, output, usage]) => (
                          <div
                            key={label}
                            className="min-w-0 rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800"
                          >
                            <h5 className="break-all text-xs font-semibold text-neutral-500">
                              Response {label} · {model}
                            </h5>
                            {usage?.outcome === "no_visible_answer" && (
                              <div role="note" className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                                <p>No visible answer produced</p>
                                {usage.finish_reason === "length" && <p>Token limit reached</p>}
                              </div>
                            )}
                            {(output || usage?.outcome !== "no_visible_answer") && (
                              <p className="mt-2 max-h-80 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-6">
                                {output || "No response recorded."}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                      {comparison.judgements?.map((judgement, index) => (
                        <div
                          key={`${judgement.judge_model_id}-${index}`}
                          className="border-t border-neutral-200 pt-3 dark:border-neutral-700"
                        >
                          <p className="break-words text-sm font-medium">
                            {judgement.judge_model_id}:{" "}
                            {judgement.verdict === "a"
                              ? "Response A"
                              : judgement.verdict === "b"
                                ? "Response B"
                                : judgement.verdict === "draw"
                                  ? "Tie"
                                  : judgement.verdict === "both_worst"
                                    ? "Both poor"
                                    : "No valid verdict"}
                          </p>
                          <p className="mt-1 text-xs text-neutral-500">
                            Presentation order:{" "}
                            {judgement.order
                              .map((side) => side.toUpperCase())
                              .join(" then ")}
                          </p>
                          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                            {judgement.reason}
                          </p>
                        </div>
                      ))}
                      {comparison.error && (
                        <FormFeedback error={comparison.error} />
                      )}
                    </div>
                  </details>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm leading-6 text-neutral-500">
              Comparisons will appear as the run progresses.
            </p>
          )}
          <Link
            to={`/leaderboards?evaluation=${encodeURIComponent(evaluationId)}&method=ai&run_id=${encodeURIComponent(runId)}`}
            className={formStyles.quiet}
          >
            View this run’s leaderboard
          </Link>
        </div>
      )}
    </QueryState>
  );
}

export default function AiRunsPanel({
  evaluation,
}: {
  evaluation: ManagedEvaluation;
}) {
  const { currentUser, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const selectedRun = params.get("run");
  const setSelectedRun = (runId: string | null) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (runId) next.set("run", runId);
        else next.delete("run");
        return next;
      },
      { replace: true },
    );
  const runs = useQuery({
    queryKey: ["platform", "runs", currentUser?.id, evaluation.id],
    queryFn: () => contributionsApi.runs(evaluation.id, isAuthenticated),
    retry: 1,
    refetchInterval: (query) =>
      query.state.data?.some(running) ? 5000 : false,
  });
  const cancel = useMutation({
    mutationFn: contributionsApi.cancelRun,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["platform"] });
    },
  });
  return (
    <div className="space-y-6">
      {evaluation.can_manage && (
        <AiRunLauncher
          evaluation={evaluation}
          onQueued={(run) => setSelectedRun(run.id)}
        />
      )}
      <section
        className={formStyles.card}
        aria-labelledby="ai-run-history-title"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="ai-run-history-title" className="text-lg font-semibold">
            AI voting runs
          </h2>
          <button
            type="button"
            onClick={() => void runs.refetch()}
            disabled={runs.isFetching}
            className={formStyles.quiet}
          >
            Refresh
          </button>
        </div>
        <QueryState
          loading={runs.isLoading}
          error={runs.error}
          onRetry={() => void runs.refetch()}
        >
          {runs.data?.length ? (
            <ul className="space-y-4">
              {runs.data.map((run) => (
                <li
                  key={run.id}
                  className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-700"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        {running(run) ? (
                          <Timer
                            className="size-4 text-primary-600 dark:text-primary-400"
                            aria-hidden
                          />
                        ) : run.status === "completed" ? (
                          <CheckCircle2
                            className="size-4 text-green-600 dark:text-green-400"
                            aria-hidden
                          />
                        ) : (
                          <Cpu
                            className="size-4 text-neutral-500"
                            aria-hidden
                          />
                        )}
                        <h3 className="text-sm font-semibold">
                          {statusLabel(run.status)}
                        </h3>
                      </div>
                      <p className="mt-1.5 text-xs leading-5 text-neutral-500">
                        {formatDate(run.created_at)} ·{" "}
                        {run.completed_pairs ?? 0} of{" "}
                        {run.total_pairs ?? run.max_pairs ?? 0} comparisons
                        {run.failed_pairs
                          ? ` · ${run.failed_pairs} failed`
                          : ""}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-neutral-500">
                        {run.reference_mode === "reference"
                          ? "With reference answers"
                          : "Blind comparison"}
                        {run.expected_answers != null
                          ? ` · ${run.answer_count ?? 0} of ${run.expected_answers} model responses`
                          : ""}
                        {run.no_visible_answer_count
                          ? ` · ${run.no_visible_answer_count} with no visible answer`
                          : ""}
                        {run.source_run_id ? " · Reused answer set" : ""}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="font-medium">
                        {run.spent_usd == null
                          ? "Spend not reported"
                          : `${money(run.spent_usd)} ${run.cost_complete === false ? "recorded" : "spent"}`}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        Budget limit {money(run.budget_usd)}
                      </p>
                    </div>
                  </div>
                  {run.cost_complete === false && (
                    <p className="mt-3 text-xs leading-5 text-neutral-500">
                      Some provider calls did not return cost information. The
                      recorded amount may be less than the final bill.
                    </p>
                  )}
                  {run.error && (
                    <div className="mt-3">
                      <FormFeedback error={run.error} />
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedRun(selectedRun === run.id ? null : run.id)
                      }
                      aria-expanded={selectedRun === run.id}
                      className={formStyles.quiet}
                    >
                      {selectedRun === run.id
                        ? "Hide decisions"
                        : "View decisions"}
                      <ChevronDown
                        className={`size-4 transition-transform ${selectedRun === run.id ? "rotate-180" : ""}`}
                        aria-hidden
                      />
                    </button>
                    {evaluation.can_manage && running(run) && (
                      <button
                        type="button"
                        disabled={cancel.isPending}
                        onClick={() => cancel.mutate(run.id)}
                        className={formStyles.secondary}
                      >
                        <Square className="size-3.5" aria-hidden />
                        Cancel run
                      </button>
                    )}
                  </div>
                  {selectedRun === run.id && (
                    <RunDetail runId={run.id} evaluationId={evaluation.id} />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No AI voting runs yet"
              description="Completed runs will show the judges, criteria, decisions, and recorded cost."
              icon={<Cpu className="size-6" aria-hidden />}
            />
          )}
        </QueryState>
        {selectedRun &&
          runs.data &&
          !runs.data.some((run) => run.id === selectedRun) && (
            <RunDetail runId={selectedRun} evaluationId={evaluation.id} />
          )}
        <div className="mt-4">
          <FormFeedback
            error={cancel.error}
            success={
              cancel.isSuccess
                ? "Cancellation requested. Check the run status for the outcome."
                : undefined
            }
          />
        </div>
      </section>
    </div>
  );
}
