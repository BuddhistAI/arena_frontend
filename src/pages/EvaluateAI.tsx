import { useDeferredValue } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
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
import {
  usePlatformEvaluation,
  usePlatformEvaluations,
  usePlatformOptions,
} from "../hooks/usePlatform";
import {
  EmptyState,
  MethodTabs,
  PageHeading,
  PlatformPage,
  QueryState,
  ScopeFilters,
} from "../components/platform/PlatformUI";
import { platformStyles as s } from "../components/platform/platformStyles";
import { EvaluationResultStatus } from "../components/platform/EvaluationResultStatus";
import { ReadMoreText } from "../components/platform/ReadMoreText";
import {
  applyScopeToParams,
  compareEvaluationResults,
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

const METHOD_DESCRIPTIONS: Record<EvaluationMethod, string> = {
  human:
    "Compare two anonymous answers and vote for the better one. Your votes help others find the right AI.",
  ai: "AI judges compare answers using stated criteria. Their votes are recorded separately from human votes.",
  script:
    "Test outputs against reference answers with a fixed scoring rule. Explore datasets and submit your results.",
};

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
    return (
      <Link
        className={s.primaryButton}
        to={evaluationLink("/studio", evaluation.id, {
          action: evaluation.can_manage ? "run" : "contribute",
        })}
      >
        {evaluation.can_manage ? "Run AI votes" : "Contribute a test case"}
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
      {evaluation.can_manage ? "Set up evaluation" : "Contribute a test case"}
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
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-primary-600 dark:text-primary-400">
          {taskLabel(evaluation.task)}
        </span>
        <span className={s.pill}>
          <AccessIcon size={12} aria-hidden="true" />
          {team ? "Assigned reviewers" : method === "human" ? "Open voting" : "Open participation"}
        </span>
      </div>
      <h2 className="break-words text-xl font-semibold">{evaluation.name}</h2>
      <p className={`${s.muted} mt-2`}>{languageSummary(evaluation)}</p>
      <EvaluationResultStatus
        summary={evaluation.result_summary}
        method={method}
        canViewResults={evaluation.can_view_results}
        className="mt-3"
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
      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 border-t border-neutral-100 pt-4 text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
        <span>
          {method === "script" &&
          evaluation.dataset_case_count !== null &&
          evaluation.dataset_case_count !== undefined
            ? `${evaluation.dataset_case_count.toLocaleString()} test cases`
            : evaluation.question_count
              ? `${evaluation.question_count.toLocaleString()} test cases`
              : evaluation.benchmark_id
                ? "Reference dataset"
                : method === "human"
                  ? "Bring your own question"
                  : "Test cases not yet added"}
        </span>
        {method === "human" && (
          <span>
            {evaluation.battle_count.toLocaleString()} completed battles
          </span>
        )}
        <span>
          {evaluation.result_visibility === "team"
            ? "Team results"
            : "Public results"}
        </span>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
        <ParticipationAction evaluation={evaluation} method={method} />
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
            Suggest a test case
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
  const evaluations = usePlatformEvaluations({
    ...scopeApiFilters(scope),
    q: deferredQuery || undefined,
    task: task || undefined,
    method,
  });
  // A link about one evaluation (e.g. from its leaderboard) shows that one
  // first, and every other one below it, so it never looks like the only one.
  const items = (evaluations.data?.items ?? [])
    .filter(
      (evaluation) =>
        evaluation.id !== focusedId && evaluation.methods.includes(method),
    )
    .sort(compareEvaluationResults);
  const hasFilters = hasScopeFilters(scope) || Boolean(query || task);

  function updateParam(key: string, value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key !== "method") next.delete("evaluation");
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
        title="Evaluate AI"
        description="Help find the best AI for Buddhist tasks."
        action={
          <Link
            className={s.secondaryButton}
            to={createEvaluationLink(scope, task)}
          >
            <Plus size={17} aria-hidden="true" />
            Create an evaluation
          </Link>
        }
      />
      <MethodTabs
        value={method}
        onChange={(next) => updateParam("method", next)}
      />
      <p className="mb-6 max-w-3xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
        {METHOD_DESCRIPTIONS[method]}
      </p>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-48 flex-1">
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
          className={`${s.input} !w-auto max-w-full !text-sm`}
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
      <details className="mb-5" open={hasScopeFilters(scope) || undefined}>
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
            setParams(updated, { replace: true });
          }}
        />
      </details>
      {focusedId && (
        <section aria-labelledby="selected-evaluation" className="mb-10">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="selected-evaluation" className="text-lg font-semibold">
              Selected evaluation
            </h2>
            <button
              type="button"
              className={`${s.textButton} !px-2 !py-1.5`}
              onClick={clearFilters}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              All evaluations
            </button>
          </div>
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
      {focusedId && (
        <h2 className="mb-3 text-lg font-semibold">Other evaluations</h2>
      )}
      <QueryState
        loading={evaluations.isLoading}
        error={evaluations.error || options.error}
        onRetry={() => {
          void evaluations.refetch();
          void options.refetch();
        }}
      >
        {items.length ? (
          <>
            <div className="grid gap-5 md:grid-cols-2">
              {items.map((evaluation) => (
                <EvaluationCard
                  key={evaluation.id}
                  evaluation={evaluation}
                  method={method}
                />
              ))}
            </div>
            {evaluations.hasNextPage && (
              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  className={s.secondaryButton}
                  disabled={evaluations.isFetchingNextPage}
                  onClick={() => {
                    void evaluations.fetchNextPage();
                  }}
                >
                  {evaluations.isFetchingNextPage
                    ? "Loading…"
                    : "Show more evaluations"}
                </button>
              </div>
            )}
          </>
        ) : focusedId && !hasFilters ? (
          <p className={s.muted}>No other evaluations use this method yet.</p>
        ) : (
          <EmptyState
            title={`No ${methodLabel(method).toLowerCase()} evaluations match`}
            description="Create an evaluation for your task, or choose different languages and context."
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
