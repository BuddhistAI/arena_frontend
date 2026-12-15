import { caseLabel } from "../components/platform/platformUtils";
import { useDeferredValue } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BarChart3,
  ChevronDown,
  FilePlus2,
  Globe2,
  LockKeyhole,
  Plus,
  Search,
  Settings2,
  Swords,
} from "lucide-react";
import { useAuth } from "../auth/use-auth-hook";
import { useEvaluationPages } from "../hooks/useEvaluationPages";
import {
  usePlatformEvaluation,
  usePlatformOptions,
} from "../hooks/usePlatform";
import {
  EmptyState,
  MethodTabs,
  PageHeading,
  PlatformPage,
  QueryState,
  ScopeFilters,
  ResultsFilters,
} from "../components/platform/PlatformUI";
import { platformStyles as s } from "../components/platform/platformStyles";
import { BenchmarkDatasetDownload } from "../components/platform/BenchmarkDatasetDownload";
import { EvaluationResultStatus } from "../components/platform/EvaluationResultStatus";
import { Pagination } from "../components/platform/Pagination";
import { ReadMoreText } from "../components/platform/ReadMoreText";
import {
  applyScopeToParams,
  createEvaluationLink,
  evaluationLink,
  hasScopeFilters,
  languageSummary,
  methodFrom,
  methodLabel,
  scopeApiFilters,
  discoveryScopeFromParams,
  rememberLanguageChange,
  clearRememberedLanguages,
  taskLabel,
} from "../components/platform/platformUtils";
import type { Evaluation, EvaluationMethod } from "../types/platform";


function ParticipationAction({
  evaluation,
  method,
}: {
  evaluation: Evaluation;
  method: EvaluationMethod;
}) {
  const { isAuthenticated, login } = useAuth();
  if (evaluation.status === "archived")
    return <span className={s.pill}>Evaluation closed</span>;
  if (evaluation.status === "draft")
    return evaluation.can_manage ? (
      <Link
        className={s.primaryButton}
        to={evaluationLink("/studio", evaluation.id, { action: "manage" })}
      >
        Finish setup
      </Link>
    ) : (
      <span className={s.pill}>Preparing evaluation</span>
    );
  if (!isAuthenticated && evaluation.participant_access === "public")
    return (
      <button
        type="button"
        className={s.primaryButton}
        onClick={() => login(false)}
      >
        Sign in to {method === "human" ? "vote" : "contribute"}
      </button>
    );
  if (!evaluation.can_participate && !evaluation.can_manage)
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-neutral-500 dark:text-neutral-400">
        <LockKeyhole size={15} aria-hidden="true" />
        Assigned reviewers only
      </span>
    );
  if (method === "human" && evaluation.arena_id)
    return (
      <Link
        className={s.primaryButton}
        to={`/arena?${new URLSearchParams({ arena: evaluation.arena_id })}`}
      >
        <Swords size={16} aria-hidden="true" />
        Compare & vote
      </Link>
    );
  if (method === "ai")
    return evaluation.can_manage ? null : (
      <Link
        className={s.primaryButton}
        to={evaluationLink("/studio", evaluation.id, { action: "contribute" })}
      >
        Contribute an example
      </Link>
    );
  if (method === "script" && evaluation.benchmark_id)
    return (
      <Link
        className={s.primaryButton}
        to={`/submit/${encodeURIComponent(evaluation.benchmark_id)}`}
      >
        Submit outputs
      </Link>
    );
  return (
    <Link
      className={s.secondaryButton}
      to={evaluationLink("/studio", evaluation.id, {
        action: evaluation.can_manage ? "manage" : "contribute",
      })}
    >
      {evaluation.can_manage ? "Set up evaluation" : "Contribute an example"}
    </Link>
  );
}

function EvaluationCard({
  evaluation,
  method,
  selected = false,
}: {
  evaluation: Evaluation;
  method: EvaluationMethod;
  // The evaluation the link to this page was about: outlined to stand out
  // from the others listed below it.
  selected?: boolean;
}) {
  const team = evaluation.participant_access === "team";
  const AccessIcon = team ? LockKeyhole : Globe2;
  return (
    <article
      className={`${s.card} flex flex-col p-5 sm:p-6 ${selected ? "ring-2 ring-primary-500 dark:ring-primary-400" : ""}`}
    >
      <h2 className="break-words text-xl font-semibold leading-snug">{evaluation.name}</h2>
      <div className={`${s.muted} mt-2 flex flex-wrap items-center gap-x-3 gap-y-1`}>
        <span>{taskLabel(evaluation.task)}</span>
        {(evaluation.input_language || evaluation.output_language) && <span>{languageSummary(evaluation)}</span>}
        {evaluation.status === "published" && (
          <span className={s.pill}>
            <AccessIcon size={12} aria-hidden="true" />
            {team ? "Assigned reviewers" : "Public"}
          </span>
        )}
      </div>
      <EvaluationResultStatus task={evaluation.task}
        summary={evaluation.result_summary}
        method={method}
        canViewResults={evaluation.can_view_results}
        className="mt-3"
        inlineEvidence
      />
      {evaluation.description && (
        <ReadMoreText text={evaluation.description} className="mt-3" />
      )}
      {evaluation.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {evaluation.tags.map((tag) => (
            <span className={s.pill} key={tag}>
              {tag}
            </span>
          ))}
        </div>
      )}
      {evaluation.result_summary?.case_count == null && (
        <p className={`${s.muted} mt-3`}>
          {evaluation.dataset_case_count || evaluation.question_count
            ? `${(evaluation.dataset_case_count || evaluation.question_count).toLocaleString()} ${caseLabel(evaluation).toLowerCase()}`
            : method === "human" ? "Bring your own question" : method === "script" ? "Reference dataset" : "No examples yet"}
        </p>
      )}
      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
        <ParticipationAction evaluation={evaluation} method={method} />
        {method === "script" && evaluation.benchmark_id && (
          <BenchmarkDatasetDownload evaluation={evaluation} />
        )}
        {evaluation.can_view_results && (
          <Link
            className={`${s.textButton} !px-3`}
            to={evaluationLink("/leaderboards", evaluation.id, { method })}
          >
            <BarChart3 size={16} aria-hidden="true" />
            Leaderboard
          </Link>
        )}
        {evaluation.can_manage && (
          <Link
            className={`${s.textButton} !px-3`}
            to={evaluationLink("/studio", evaluation.id, { action: "manage" })}
            aria-label={`Manage ${evaluation.name}`}
          >
            <Settings2 size={16} aria-hidden="true" />
            <span className="sm:sr-only">Manage</span>
          </Link>
        )}
        </div>
      </div>
      {evaluation.status === "published" &&
        (evaluation.can_participate ||
          evaluation.participant_access === "public") &&
        !(method === "ai" && !evaluation.can_manage) && (
          <Link
            className="mt-4 inline-flex w-fit items-center gap-1.5 rounded text-xs text-primary-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-300"
            to={evaluationLink("/studio", evaluation.id, {
              action: "contribute",
            })}
          >
            <FilePlus2 size={13} aria-hidden="true" />
            Suggest an example
          </Link>
        )}
      {method === "ai" && evaluation.can_view_results && (
        <Link
          className="mt-4 inline-flex w-fit items-center gap-1.5 rounded text-xs text-primary-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-300"
          to={evaluationLink("/studio", evaluation.id, { action: "run" })}
        >
          View AI judging runs
        </Link>
      )}
    </article>
  );
}

export default function EvaluateAI() {
  const [params, setParams] = useSearchParams();
  const scope = discoveryScopeFromParams(params);
  const focusedId = params.get("evaluation");
  const focused = usePlatformEvaluation(
    focusedId,
    params.has("method") ? methodFrom(params.get("method")) : undefined,
  );
  const method = methodFrom(
    params.get("method"),
    focused.data?.result_summary?.method ?? focused.data?.methods[0] ?? "human",
  );
  const query = params.get("q") ?? "";
  const deferredQuery = useDeferredValue(query);
  const task = params.get("task") ?? "";
  const options = usePlatformOptions();
  // A link about one evaluation (e.g. from its leaderboard) shows that one
  // first, and every other one below it, so it never looks like the only one.
  const evaluations = useEvaluationPages({
    ...scopeApiFilters(scope),
    q: deferredQuery || undefined,
    task: task || undefined,
    method,
    exclude: focused.data?.id ?? focusedId ?? undefined,
  });
  const hasFilters = hasScopeFilters(scope) || Boolean(query || task);

  function updateParam(key: string, value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key !== "method") next.delete("evaluation");
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  }

  function clearFilters() {
    clearRememberedLanguages();
    setParams({ method }, { replace: true });
  }

  return (
    <PlatformPage>
      <PageHeading
        title="Evaluate AIs"
        action={
          <Link
            className={s.secondaryButton}
            to={createEvaluationLink(scope, task)}
            aria-label="Create an evaluation"
          >
            <Plus size={17} aria-hidden="true" />
            <span className="sm:hidden">Create</span><span className="hidden sm:inline">Create an evaluation</span>
          </Link>
        }
      />
      <MethodTabs
        value={method}
        onChange={(next) => updateParam("method", next)}
      />
      <ResultsFilters scope={scope} task={task ? options.data?.tasks.find(item => item.id === task)?.label ?? taskLabel(task) : undefined} query={query}>
        <div className="mb-4 flex flex-wrap gap-3">
          <div className="relative min-w-0 basis-full sm:flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-3 top-3.5 text-neutral-500"
              aria-hidden="true"
            />
            <input
              className={`${s.input} pl-10`}
              type="search"
              aria-label="Search evaluations"
              placeholder="Search evaluations"
              value={query}
              onChange={(event) => updateParam("q", event.target.value)}
            />
          </div>
          <select
            className={`${s.input} sm:!w-auto max-w-full !text-sm`}
            aria-label="Filter evaluations by task"
            value={task}
            onChange={(event) => updateParam("task", event.target.value)}
          >
            <option value="">All tasks</option>
            {options.data?.tasks.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button type="button" className={s.textButton} onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
        <details className="mb-4" open={hasScopeFilters(scope) || undefined}>
          <summary className="mb-3 flex w-fit cursor-pointer items-center gap-2 rounded py-1 text-sm text-neutral-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-neutral-400">
            Languages & context
            <ChevronDown size={15} aria-hidden="true" />
          </summary>
          <ScopeFilters
            value={scope}
            options={options.data}
            onChange={(next) => {
              rememberLanguageChange(scope, next);
              const updated = applyScopeToParams(params, next);
              updated.delete("evaluation");
              updated.delete("page");
              setParams(updated, { replace: true });
            }}
          />
        </details>
      </ResultsFilters>
      {focusedId && (
        <section aria-labelledby="selected-evaluation" className="mb-10">
          <h2 id="selected-evaluation" className="mb-3 text-lg font-semibold">
            Selected evaluation
          </h2>
          <QueryState
            loading={focused.isLoading}
            error={focused.error}
            onRetry={() => void focused.refetch()}
          >
            {focused.data &&
              (focused.data.methods.includes(method) ? (
                <EvaluationCard
                  evaluation={focused.data}
                  method={method}
                  selected
                />
              ) : (
                <p className={`${s.card} ${s.muted} p-5`}>
                  {focused.data.name} does not use this method. Choose another
                  method above, or an evaluation below.
                </p>
              ))}
          </QueryState>
        </section>
      )}
      <div ref={evaluations.top} className="scroll-mt-20 lg:scroll-mt-6" />
      {focusedId && (
        <h2 className="mb-3 text-lg font-semibold">Other evaluations</h2>
      )}
      <QueryState
        loading={evaluations.loading}
        error={evaluations.error || options.error}
        onRetry={() => {
          void evaluations.refetch();
          void options.refetch();
        }}
      >
        {evaluations.items.length ? (
          <>
            <div
              className={`grid gap-5 transition-opacity md:grid-cols-2 ${evaluations.changing ? "opacity-50" : ""}`}
              aria-busy={evaluations.changing}
            >
              {evaluations.items.map((evaluation) => (
                <EvaluationCard
                  key={evaluation.id}
                  evaluation={evaluation}
                  method={method}
                />
              ))}
            </div>
            <Pagination label="Evaluation pages" {...evaluations.pagination} />
          </>
        ) : focusedId && !hasFilters ? (
          <p className={s.muted}>No other evaluations use this method yet.</p>
        ) : (
          <EmptyState
            title={`No ${methodLabel(method).toLowerCase()} evaluations match`}
            description="Try a different task or language."
            action={
              <>
                {hasFilters && (
                  <button
                    type="button"
                    className={s.secondaryButton}
                    onClick={clearFilters}
                  >
                    All evaluations
                  </button>
                )}
                <Link
                  className={s.primaryButton}
                  to={createEvaluationLink(scope, task)}
                >
                  <Plus size={17} aria-hidden="true" />
                  Create an evaluation
                </Link>
              </>
            }
          />
        )}
      </QueryState>
    </PlatformPage>
  );
}
