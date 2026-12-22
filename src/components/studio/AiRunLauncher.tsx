import { supportsAiVoting } from "../../utils/openRouterModels";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cpu, LoaderCircle, Play } from "lucide-react";
import { useTranslation } from "react-i18next";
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
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const options = usePlatformOptions();
  const limits = (options.data as OptionsWithLimits | undefined)?.ai_limits;
  const maxRunBudget = Number(limits?.max_run_usd ?? 10);
  const maxComparisons = limits?.max_pairs ?? 10000;
  const [judges, setJudges] = useState(evaluation.judge_model_ids || []);
  const [rubric, setRubric] = useState(evaluation.rubric || "");
  const [budget, setBudget] = useState("1.00");
  const [referenceMode, setReferenceMode] = useState<ReferenceMode>(
    evaluation.reference_mode || "blind",
  );
  // People and the AI judge grade the same answers: every AI answers every question.
  const shared = Boolean(evaluation.shared_answers);
  const caseCount = evaluation.dataset_case_count ?? evaluation.question_count;
  const modelCount = evaluation.model_ids?.length || 0;
  // Such a test starts with every pair; another one starts small.
  const [maxPairs, setMaxPairs] = useState(shared ? String(Math.max(1, Math.min(maxComparisons, caseCount * modelCount * (modelCount - 1) / 2))) : "20");
  const [generateAll, setGenerateAll] = useState(shared);
  const [reuseAnswers, setReuseAnswers] = useState(false);
  const [sourceRunId, setSourceRunId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const requestIdentity = useRef<{ key: string; id: string } | null>(null);
  const [estimatedRequest, setEstimatedRequest] = useState("");
  const published = evaluation.status === "published";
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
      setError(t("studioSetup.aiRun.waitForEstimate"));
      return;
    }
    if (judges.some((judge) => evaluation.model_ids?.includes(judge))) {
      setError(t("studioSetup.judging.distinctJudges"));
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
          {t("studioSetup.aiRun.title")}
        </h2>
      </div>
      {!published ? (
        <p className="mt-5 rounded-lg bg-neutral-50 p-4 text-sm leading-6 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
          {t("studioSetup.aiRun.publishFirst")}
        </p>
      ) : caseCount === 0 ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
            {t("studioSetup.aiRun.addCasesFirst")}
          </p>
          <Link
            to={`/studio?evaluation=${encodeURIComponent(evaluation.id)}&action=contribute`}
            className={formStyles.secondary}
          >
            {t("studioSetup.aiRun.addCases")}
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
            label={t("studioSetup.judging.models")}
            value={judges}
            onChange={setJudges}
            models={modelCatalog.data?.models.filter(
              (model) => supportsAiVoting(model) && !evaluation.model_ids?.includes(model.id),
            )}
            loading={modelCatalog.isLoading}
            error={modelCatalog.error}
            max={3}
            hint={t("studioSetup.aiRun.judgesHint")}
          />
          <Field label={t("studioSetup.judging.criteria")} htmlFor="run-rubric">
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
            {!shared && <label className="flex cursor-pointer items-start gap-3">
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
                  {t("studioSetup.aiRun.reuse")}
                </span>
                <span className="mt-1 block text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                  {t("studioSetup.aiRun.reuseHint")}
                </span>
              </span>
            </label>}
            {reuseAnswers && (
              <div className="ml-7">
                <Field label={t("studioSetup.aiRun.answerSet")} htmlFor="run-source">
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
                        ? t("studioSetup.aiRun.findingRuns")
                        : t("studioSetup.aiRun.chooseAnswerSet")}
                    </option>
                    {reusable.data?.map((run) => (
                      <option key={run.id} value={run.id}>
                        {[
                          run.evaluation_name || t("studioSetup.aiRun.previousEvaluation"),
                          formatDate(run.created_at),
                          t("studioSetup.aiRun.answers", { count: run.answer_count }),
                          run.reference_mode === "reference"
                            ? t("studioSetup.aiRun.withReferences")
                            : t("studioSetup.aiRun.blind"),
                        ].join(" · ")}
                      </option>
                    ))}
                  </select>
                </Field>
                {reusable.data?.length === 0 && (
                  <p className={formStyles.hint}>
                    {t("studioSetup.aiRun.noAnswerSets")}
                  </p>
                )}
                <FormFeedback error={reusable.error} />
              </div>
            )}
            <label
              className={`flex items-start gap-3 ${reuseAnswers || shared ? "opacity-60" : "cursor-pointer"}`}
            >
              <input
                type="checkbox"
                checked={generateAll}
                disabled={reuseAnswers || shared}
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
                  {t("studioSetup.aiRun.coverAll")}
                </span>
                <span className="mt-1 block text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                  {fullAnswerCount > 0
                    ? t("studioSetup.aiRun.coverAllHintCount", { count: fullAnswerCount })
                    : t("studioSetup.aiRun.coverAllHint")}
                </span>
              </span>
            </label>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label={t("studioSetup.aiRun.maxSpend")}
              htmlFor="run-budget"
              hint={t("studioSetup.aiRun.maxSpendHint", { amount: money(maxRunBudget) })}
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
              label={t("studioSetup.aiRun.maxComparisons")}
              htmlFor="run-pairs"
              hint={
                reuseAnswers
                  ? t("studioSetup.aiRun.reusedPairs")
                  : generateAll
                    ? t("studioSetup.aiRun.minimumPairs", { count: minimumComparisons })
                    : t("studioSetup.aiRun.comparisonHint")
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
                  {t("studioSetup.aiRun.preparing")}
                </p>
              ) : estimate.error ? (
                <>
                  <FormFeedback error={estimate.error} />
                  <button
                    type="button"
                    onClick={() => void estimate.refetch()}
                    className={`${formStyles.quiet} mt-2`}
                  >
                    {t("studioSetup.aiRun.retryEstimate")}
                  </button>
                </>
              ) : (
                estimate.data && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold">
                        {t("studioSetup.aiRun.estimateTitle")}
                      </h3>
                      <strong className="text-lg font-semibold">
                        {money(estimate.data.estimated_total_usd)}
                      </strong>
                    </div>
                    <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-neutral-500">{t("studioSetup.aiRun.newAnswers")}</dt>
                        <dd className="mt-1 font-medium">
                          {Math.max(
                            0,
                            estimate.data.unique_answers -
                              estimate.data.cached_answers,
                          ).toLocaleString(i18n.language)}{" "}
                          · {money(estimate.data.estimated_candidate_cost_usd)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">{t("studioSetup.aiRun.reusedAnswers")}</dt>
                        <dd className="mt-1 font-medium">
                          {estimate.data.cached_answers.toLocaleString(i18n.language)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">{t("studioSetup.aiRun.judgedComparisons")}</dt>
                        <dd className="mt-1 font-medium">
                          {estimate.data.total_pairs.toLocaleString(i18n.language)} ·{" "}
                          {money(estimate.data.estimated_judge_cost_usd)}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-3 text-xs leading-5 text-neutral-500">
                      {t("studioSetup.aiRun.estimateNote")}
                    </p>
                    {estimate.data.estimated_total_usd > Number(budget) && (
                      <p className="mt-3 text-sm leading-6 text-amber-700 dark:text-amber-300">
                        {t("studioSetup.aiRun.overCap")}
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
                ? t("studioSetup.aiRun.queued")
                : undefined
            }
          />
          <SubmitButton pending={start.isPending} disabled={!estimateReady}>
            <Play className="size-4" aria-hidden />
            {t("studioSetup.aiRun.start")}
          </SubmitButton>
          <p className="text-xs leading-5 text-neutral-500">
            {t("studioSetup.aiRun.startNote")}
          </p>
        </form>
      )}
    </section>
  );
}
