import { supportsAiVoting } from "../../utils/openRouterModels";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cpu, LoaderCircle, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { contributionsApi } from "../../api/contributions";
import { useAuth } from "../../auth/use-auth-hook";
import { usePlatformOptions } from "../../hooks/usePlatform";
import type { PlatformOptions } from "../../types/platform";
import type {
  AiEvaluationRun,
  AiRunRequest,
  ManagedEvaluation,
  ReferenceMode,
} from "../../types/contributions";
import { Field, FormFeedback, SubmitButton } from "./FormUI";
import { formStyles, formatDate, money } from "./formUtils";
import ModelPicker from "./ModelPicker";
import ReferenceModePicker from "./ReferenceModePicker";

type OptionsWithLimits = PlatformOptions & {
  ai_limits?: {
    max_run_usd?: number;
    max_pairs?: number;
    max_models?: number;
    max_unique_answers?: number;
  };
};

export default function AiRunLauncher({
  evaluation,
  onQueued,
}: {
  evaluation: ManagedEvaluation;
  onQueued: (run: AiEvaluationRun) => void;
}) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const options = usePlatformOptions();
  const limits = (options.data as OptionsWithLimits | undefined)?.ai_limits;
  const maxRunBudget = Number(limits?.max_run_usd ?? 10);
  const maxComparisons = limits?.max_pairs ?? 10000;
  const [judges, setJudges] = useState(evaluation.judge_model_ids || []);
  const [rubric, setRubric] = useState(evaluation.rubric || "");
  const [budget, setBudget] = useState("1.00");
  const [maxPairs, setMaxPairs] = useState("20");
  const [referenceMode, setReferenceMode] = useState<ReferenceMode>(
    evaluation.reference_mode || "blind",
  );
  const [generateAll, setGenerateAll] = useState(false);
  const [reuseAnswers, setReuseAnswers] = useState(false);
  const [sourceRunId, setSourceRunId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const requestIdentity = useRef<{ key: string; id: string } | null>(null);
  const [estimatedRequest, setEstimatedRequest] = useState("");
  const published = evaluation.status === "published";
  const caseCount = evaluation.dataset_case_count ?? evaluation.question_count;
  const modelCount = evaluation.model_ids?.length || 0;
  const fullAnswerCount = modelCount * caseCount;
  const coverageComparisons = caseCount * Math.ceil(modelCount / 2);
  const minimumComparisons =
    generateAll && !reuseAnswers ? Math.max(1, coverageComparisons) : 1;
  const modelCatalog = useQuery({
    queryKey: ["platform", "availableModels", currentUser?.id],
    queryFn: contributionsApi.availableModels,
    enabled: published && caseCount > 0,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const reusable = useQuery({
    queryKey: ["platform", "reusableRuns", currentUser?.id, evaluation.id],
    queryFn: () => contributionsApi.reusableRuns(evaluation.id),
    enabled: published && caseCount > 0 && reuseAnswers,
    staleTime: 30_000,
    retry: 1,
  });
  const request: AiRunRequest = {
    budget_usd: Number(budget),
    max_pairs: Number(maxPairs),
    judge_model_ids: judges,
    rubric: rubric.trim(),
    reference_mode: referenceMode,
    generate_all_answers: generateAll,
    ...(reuseAnswers && sourceRunId ? { source_run_id: sourceRunId } : {}),
  };
  const requestKey = JSON.stringify(request);
  const valid =
    published &&
    caseCount > 0 &&
    judges.length > 0 &&
    rubric.trim().length > 0 &&
    Number(budget) > 0 &&
    Number(budget) <= maxRunBudget &&
    Number.isInteger(Number(maxPairs)) &&
    Number(maxPairs) >= minimumComparisons &&
    Number(maxPairs) <= maxComparisons &&
    (!reuseAnswers || Boolean(sourceRunId));
  useEffect(() => {
    if (!valid) return;
    const timeout = window.setTimeout(
      () => setEstimatedRequest(requestKey),
      500,
    );
    return () => window.clearTimeout(timeout);
  }, [requestKey, valid]);
  const estimate = useQuery({
    queryKey: [
      "platform",
      "runEstimate",
      currentUser?.id,
      evaluation.id,
      estimatedRequest,
    ],
    queryFn: () =>
      contributionsApi.estimateRun(
        evaluation.id,
        JSON.parse(estimatedRequest) as AiRunRequest,
      ),
    enabled:
      valid && Boolean(estimatedRequest) && estimatedRequest === requestKey,
    staleTime: 30_000,
    retry: false,
  });
  const estimateReady =
    valid &&
    estimatedRequest === requestKey &&
    estimate.isSuccess &&
    !estimate.isFetching;
  const start = useMutation({
    mutationFn: (runRequest: AiRunRequest) =>
      contributionsApi.createRun(evaluation.id, runRequest),
    onSuccess: (run) => {
      requestIdentity.current = null;
      void queryClient.invalidateQueries({ queryKey: ["platform"] });
      onQueued(run);
    },
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!estimateReady) {
      setError("Wait for the current cost estimate before starting this run.");
      return;
    }
    if (judges.some((judge) => evaluation.model_ids?.includes(judge))) {
      setError(
        "Choose AI judges that are different from the models being compared.",
      );
      return;
    }
    if (!requestIdentity.current || requestIdentity.current.key !== requestKey)
      requestIdentity.current = { key: requestKey, id: crypto.randomUUID() };
    start.mutate({ ...request, request_id: requestIdentity.current.id });
  };
  return (
    <section className={formStyles.card} aria-labelledby="ai-run-title">
      <div className="flex items-center gap-2.5">
        <Cpu
          className="size-5 text-primary-600 dark:text-primary-400"
          aria-hidden
        />
        <h2 id="ai-run-title" className="text-lg font-semibold">
          Run AI voting
        </h2>
      </div>
      <p className="mt-2 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
        Compare model responses to accepted questions or examples, using the same judging
        criteria for each pair.
      </p>
      {!published ? (
        <p className="mt-5 rounded-lg bg-neutral-50 p-4 text-sm leading-6 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
          Publish the evaluation and accept at least one question or example before
          starting a run.
        </p>
      ) : caseCount === 0 ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
            Add questions or examples first. At least one accepted question or input is
            needed before AI voting can be estimated or started.
          </p>
          <Link
            to={`/studio?evaluation=${encodeURIComponent(evaluation.id)}&action=contribute`}
            className={formStyles.secondary}
          >
            Add questions or examples
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-5">
          <ReferenceModePicker
            value={referenceMode}
            onChange={setReferenceMode}
          />
          <ModelPicker
            id="run-judges"
            label="Judge models for AI voting"
            value={judges}
            onChange={setJudges}
            models={modelCatalog.data?.models.filter(
              (model) => supportsAiVoting(model) && !evaluation.model_ids?.includes(model.id),
            )}
            loading={modelCatalog.isLoading}
            error={modelCatalog.error}
            max={3}
            hint="Choose up to three independent models from OpenRouter or your linked providers. Contestants are excluded."
          />
          <Field label="Judging criteria" htmlFor="run-rubric">
            <textarea
              id="run-rubric"
              value={rubric}
              onChange={(event) => setRubric(event.target.value)}
              rows={4}
              required
              maxLength={8000}
              className={formStyles.input}
            />
          </Field>
          <div className="space-y-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-700">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={reuseAnswers}
                onChange={(event) => {
                  setReuseAnswers(event.target.checked);
                  if (!event.target.checked) setSourceRunId("");
                }}
                className="mt-1 size-4 shrink-0 accent-primary-600"
              />
              <span>
                <span className="block text-sm font-medium">
                  Reuse model answers from a previous run
                </span>
                <span className="mt-1 block text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                  Compare blind judging with reference-based judging using
                  exactly the same answers and comparison pairs.
                </span>
              </span>
            </label>
            {reuseAnswers && (
              <div className="ml-7">
                <Field label="Compatible answer set" htmlFor="run-source">
                  <select
                    id="run-source"
                    value={sourceRunId}
                    onChange={(event) => {
                      setSourceRunId(event.target.value);
                      const run = reusable.data?.find(
                        (item) => item.id === event.target.value,
                      );
                      if (run?.total_pairs)
                        setMaxPairs(String(run.total_pairs));
                      if (run)
                        setGenerateAll(run.answer_count === fullAnswerCount);
                    }}
                    disabled={reusable.isLoading}
                    required
                    className={formStyles.input}
                  >
                    <option value="">
                      {reusable.isLoading
                        ? "Finding compatible runs…"
                        : "Choose a saved answer set"}
                    </option>
                    {reusable.data?.map((run) => (
                      <option key={run.id} value={run.id}>
                        {run.evaluation_name || "Previous evaluation"} ·{" "}
                        {formatDate(run.created_at)} · {run.answer_count}{" "}
                        answers ·{" "}
                        {run.reference_mode === "reference"
                          ? "with references"
                          : "blind"}
                      </option>
                    ))}
                  </select>
                </Field>
                {reusable.data?.length === 0 && (
                  <p className={formStyles.hint}>
                    No complete answer set has the same questions, model setup,
                    and instructions yet. All requested responses must be saved
                    before they can be reused.
                  </p>
                )}
                <FormFeedback error={reusable.error} />
              </div>
            )}
            <label
              className={`flex items-start gap-3 ${reuseAnswers ? "opacity-60" : "cursor-pointer"}`}
            >
              <input
                type="checkbox"
                checked={generateAll}
                disabled={reuseAnswers}
                onChange={(event) => {
                  setGenerateAll(event.target.checked);
                  if (event.target.checked)
                    setMaxPairs(
                      String(
                        Math.min(
                          maxComparisons,
                          Math.max(Number(maxPairs), coverageComparisons),
                        ),
                      ),
                    );
                }}
                className="mt-1 size-4 shrink-0 accent-primary-600"
              />
              <span>
                <span className="block text-sm font-medium">
                  Cover every question and model
                </span>
                <span className="mt-1 block text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                  Generate one answer from every model for every question, then
                  use a balanced set of comparisons.
                  {fullAnswerCount > 0
                    ? ` This evaluation has ${fullAnswerCount.toLocaleString()} question–model combinations.`
                    : ""}
                </span>
              </span>
            </label>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Maximum spend (USD)"
              htmlFor="run-budget"
              hint={`This cap covers new model answers and AI judging. The platform allows up to ${money(maxRunBudget)} per run.`}
            >
              <input
                id="run-budget"
                type="number"
                min="0.01"
                max={maxRunBudget}
                step="0.01"
                required
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                className={formStyles.input}
              />
            </Field>
            <Field
              label="Maximum comparisons"
              htmlFor="run-pairs"
              hint={
                reuseAnswers
                  ? "Reused runs keep the original comparison pairs."
                  : generateAll
                    ? `At least ${minimumComparisons.toLocaleString()} comparisons include every question and model.`
                    : "A comparison is one pair of model responses evaluated by your judges."
              }
            >
              <input
                id="run-pairs"
                type="number"
                min={minimumComparisons}
                max={maxComparisons}
                step="1"
                required
                disabled={reuseAnswers}
                value={maxPairs}
                onChange={(event) => setMaxPairs(event.target.value)}
                className={formStyles.input}
              />
            </Field>
          </div>
          {valid && (
            <div
              className="rounded-xl bg-neutral-50 p-4 dark:bg-neutral-800"
              aria-live="polite"
            >
              {estimatedRequest !== requestKey ||
              (!estimateReady && !estimate.error) ? (
                <p className="flex items-center gap-2 text-sm text-neutral-500">
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                  Preparing cost estimate…
                </p>
              ) : estimate.error ? (
                <>
                  <FormFeedback error={estimate.error} />
                  <button
                    type="button"
                    onClick={() => void estimate.refetch()}
                    className={`${formStyles.quiet} mt-2`}
                  >
                    Try the estimate again
                  </button>
                </>
              ) : (
                estimate.data && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold">
                        Estimated cost for this run
                      </h3>
                      <strong className="text-lg font-semibold">
                        {money(estimate.data.estimated_total_usd)}
                      </strong>
                    </div>
                    <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-neutral-500">New model answers</dt>
                        <dd className="mt-1 font-medium">
                          {Math.max(
                            0,
                            estimate.data.unique_answers -
                              estimate.data.cached_answers,
                          ).toLocaleString()}{" "}
                          · {money(estimate.data.estimated_candidate_cost_usd)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Reused answers</dt>
                        <dd className="mt-1 font-medium">
                          {estimate.data.cached_answers.toLocaleString()}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Judged comparisons</dt>
                        <dd className="mt-1 font-medium">
                          {estimate.data.total_pairs.toLocaleString()} ·{" "}
                          {money(estimate.data.estimated_judge_cost_usd)}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-3 text-xs leading-5 text-neutral-500">
                      Conservative estimate using the available model prices. No
                      model inference is used to prepare this estimate; actual
                      recorded cost appears with the run.
                    </p>
                    {estimate.data.estimated_total_usd > Number(budget) && (
                      <p className="mt-3 text-sm leading-6 text-amber-700 dark:text-amber-300">
                        The estimate is above your spending cap. The run may
                        stop before completing all answers and comparisons.
                      </p>
                    )}
                  </>
                )
              )}
            </div>
          )}
          <FormFeedback
            error={error || start.error}
            success={
              start.isSuccess
                ? "AI voting has been queued. Progress and recorded decisions appear below."
                : undefined
            }
          />
          <SubmitButton pending={start.isPending} disabled={!estimateReady}>
            <Play className="size-4" aria-hidden />
            Start AI voting
          </SubmitButton>
          <p className="text-xs leading-5 text-neutral-500">
            Starting a run uses the configured inference budget. Decisions
            remain separate from human votes.
          </p>
        </form>
      )}
    </section>
  );
}
