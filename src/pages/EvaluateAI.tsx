import { caseCount } from "../components/platform/platformUtils";
import { useDeferredValue, useId, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  FilePlus2,
  LockKeyhole,
  Plus,
  Search,
  Settings2,
  SlidersHorizontal,
  Scale,
} from "lucide-react";
import { useAuth } from "../auth/use-auth-hook";
import { useEvaluationPages } from "../hooks/useEvaluationPages";
import {
  usePlatformEvaluation,
  usePlatformOptions,
  useVotedEvaluations,
} from "../hooks/usePlatform";
import {
  EmptyState,
  PageHeading,
  PlatformPage,
  QueryState,
  ScopeFilters,
} from "../components/platform/PlatformUI";
import { platformStyles as s } from "../components/platform/platformStyles";
import { EvaluationResultStatus } from "../components/platform/EvaluationResultStatus";
import { BenchmarkDatasetDownload } from "../components/platform/BenchmarkDatasetDownload";
import { Pagination } from "../components/platform/Pagination";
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
  taskChoices,
  PRIMARY_TASKS,
  taskLabel,
  caseKind,
} from "../components/platform/platformUtils";
import type { Evaluation, EvaluationMethod } from "../types/platform";
import { scriptLang } from "../lib/script";
import { CopyEmail, MyAssignments } from "../components/MyAssignments";
import { arenaVoteLink, useMyAssignments } from "../hooks/useMyAssignments";


function ParticipationAction({
  evaluation,
  method,
}: {
  evaluation: Evaluation;
  method: EvaluationMethod;
}) {
  const { t } = useTranslation();
  const { isAuthenticated, login } = useAuth();
  if (evaluation.status === "archived")
    return <span className={s.pill}>{t("platform.evaluate.closed")}</span>;
  if (evaluation.status === "draft")
    return evaluation.can_manage ? (
      <Link
        className={s.primaryButton}
        to={evaluationLink("/studio", evaluation.id, { action: "manage" })}
      >
        {t("platform.evaluate.finishSetup")}
      </Link>
    ) : (
      <span className={s.pill}>{t("platform.evaluate.preparing")}</span>
    );
  if (!isAuthenticated && evaluation.participant_access === "public")
    return (
      <button
        type="button"
        className={s.primaryButton}
        onClick={() => login(false)}
      >
        {t(method === "human" ? "platform.evaluate.signInToVote" : method === "script" ? "platform.evaluate.signInToSubmit" : "platform.evaluate.signInToContribute")}
      </button>
    );
  if (!evaluation.can_participate && !evaluation.can_manage)
    return (
      <span className="flex flex-col gap-0.5 text-sm text-neutral-500 dark:text-neutral-400">
        <span className="inline-flex items-center gap-1.5">
          <LockKeyhole size={15} aria-hidden="true" />
          {t("platform.evaluate.assignedOnly")}
        </span>
        {isAuthenticated && <span className="text-xs">{t("platform.evaluate.assignedOnlyHint")}</span>}
      </span>
    );
  if (method === "human" && evaluation.arena_id)
    return (
      <Link
        className={s.primaryButton}
        to={arenaVoteLink(evaluation.arena_id)}
      >
        <Scale size={16} aria-hidden="true" />
        {t("platform.evaluate.compareAndVote")}
      </Link>
    );
  if (method === "ai")
    return evaluation.can_manage ? null : (
      <Link
        className={s.primaryButton}
        to={evaluationLink("/studio", evaluation.id, { action: "contribute" })}
      >
        {t("platform.shared.contributeExample")}
      </Link>
    );
  if (method === "script" && evaluation.benchmark_id)
    return (
      <Link
        className={s.primaryButton}
        to={`/submit/${encodeURIComponent(evaluation.benchmark_id)}`}
      >
        {t("platform.evaluate.submitOutputs")}
      </Link>
    );
  return (
    <Link
      className={s.secondaryButton}
      to={evaluationLink("/studio", evaluation.id, {
        action: evaluation.can_manage ? "manage" : "contribute",
      })}
    >
      {evaluation.can_manage ? t("platform.evaluate.setUp") : t("platform.shared.contributeExample")}
    </Link>
  );
}

/**
 * One evaluation, small enough that a screen holds several: what it tests,
 * how far voting has got, and one button to take part. Its description is
 * cut to two lines; the rest is on its results page.
 */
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
  const { t } = useTranslation();
  const team = evaluation.participant_access === "team";
  const summary = evaluation.result_summary?.method === method ? evaluation.result_summary : null;
  const iconLink = "inline-flex size-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-primary-300";
  const canSuggest = evaluation.status === "published" &&
    (evaluation.can_participate || evaluation.participant_access === "public") &&
    !(method === "ai" && !evaluation.can_manage);
  return (
    <article
      className={`flex flex-col p-5 ${selected ? "ring-2 ring-inset ring-primary-500 dark:ring-primary-400" : ""}`}
    >
      <p className="sharp-label mb-2 flex flex-wrap items-center gap-x-1.5 text-neutral-500 dark:text-neutral-400">
        <span>{taskLabel(evaluation.task, evaluation.task_names)}</span>
        {(evaluation.input_language || evaluation.output_language) && <span>· {languageSummary(evaluation)}</span>}
        {team && evaluation.status === "published" && (
          <span className="inline-flex items-center gap-1">
            · <LockKeyhole size={11} aria-hidden="true" />
            {t("platform.shared.assignedReviewers")}
          </span>
        )}
      </p>
      <h2 lang={scriptLang(evaluation.name)} className="line-clamp-2 break-words text-base font-semibold leading-snug text-neutral-950 dark:text-neutral-50">
        {evaluation.name}
      </h2>
      {evaluation.description && (
        <p lang={scriptLang(evaluation.description)} title={evaluation.description}
          className="mt-2 line-clamp-2 break-words text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          {evaluation.description}
        </p>
      )}
      <EvaluationResultStatus
        task={evaluation.task}
        summary={evaluation.result_summary}
        method={method}
        canViewResults={evaluation.can_view_results}
        className="mt-3"
        inlineEvidence
      />
      {!summary?.case_count && (
        <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
          {evaluation.dataset_case_count || evaluation.question_count
            ? caseCount(evaluation.task, evaluation.dataset_case_count || evaluation.question_count)
            : method === "human" ? t("platform.evaluate.bringQuestion") : method === "script" ? t("platform.evaluate.referenceDataset") : t("platform.evaluate.noExamples")}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-1 pt-4">
        <ParticipationAction evaluation={evaluation} method={method} />
        {method === "script" && evaluation.benchmark_id && (
          <BenchmarkDatasetDownload evaluation={evaluation} />
        )}
        <div className="ml-auto flex items-center">
          {canSuggest && (
            <Link className={iconLink}
              to={evaluationLink("/studio", evaluation.id, { action: "contribute" })}
              aria-label={t("platform.evaluate.suggestCase", { context: caseKind(evaluation) })}
              title={t("platform.evaluate.suggestCase", { context: caseKind(evaluation) })}>
              <FilePlus2 size={16} aria-hidden="true" />
            </Link>
          )}
          {evaluation.can_view_results && (
            <Link className={iconLink}
              to={method === "ai" ? evaluationLink("/studio", evaluation.id, { action: "run" }) : evaluationLink("/leaderboards", evaluation.id, { method })}
              aria-label={method === "ai" ? t("platform.shared.viewAiRuns") : t("platform.shared.leaderboard")}
              title={method === "ai" ? t("platform.shared.viewAiRuns") : t("platform.shared.leaderboard")}>
              <BarChart3 size={16} aria-hidden="true" />
            </Link>
          )}
          {evaluation.can_manage && (
            <Link className={iconLink}
              to={evaluationLink("/studio", evaluation.id)}
              aria-label={t("platform.shared.manageName", { name: evaluation.name })}
              title={t("platform.shared.manage")}>
              <Settings2 size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/** Evaluations this person has voted in and can vote in again. */
function ContinueVoting() {
  const { t } = useTranslation();
  const voted = useVotedEvaluations();
  // Assigned ones are already listed, with their progress, under Your assignments.
  const { assignments } = useMyAssignments();
  const assigned = new Set(assignments.map((challenge) => challenge.id));
  const items = (voted.data ?? [])
    .filter((evaluation) => evaluation.can_participate && !assigned.has(evaluation.arena_id ?? ""))
    .slice(0, 3);
  if (!items.length) return null;
  return (
    <section aria-labelledby="continue-voting" className="mb-6">
      <h2 id="continue-voting" className="mb-2 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
        {t("platform.evaluate.continueVoting")}
      </h2>
      <ul className="sharp-grid sm:grid-cols-2">
        {items.map((evaluation) => (
          <li key={evaluation.id}
            className="flex items-center gap-3 rounded-xl border border-primary-200 bg-primary-50/60 px-4 py-3 dark:border-primary-900 dark:bg-primary-950/30">
            <span lang={scriptLang(evaluation.name)} className="min-w-0 flex-1 truncate text-sm font-medium">{evaluation.name}</span>
            <Link className={`${s.primaryButton} !min-h-9 shrink-0 !px-3 !py-1.5`}
              to={arenaVoteLink(evaluation.arena_id ?? "")}
              aria-label={t("platform.evaluate.voteIn", { name: evaluation.name })}>
              <Scale size={15} aria-hidden="true" />
              {t("platform.evaluate.vote")}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Enough cards to fill two or three columns evenly. */
const CARDS_PER_PAGE = 12;

export default function EvaluateAI() {
  const { t } = useTranslation();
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
  }, { pageSize: CARDS_PER_PAGE });
  const { isAuthenticated } = useAuth();
  // Voting by people is what most visitors come for, so it is the default;
  // AI voting and script scoring are one choice under "More filters".
  // "Submit your AI's answers" (method=script) is a page of its own, not a filter.
  const methodChosen = params.get("method") === "ai" ? 1 : 0;
  const extraFilters = (scope.input_language ? 1 : 0) + (scope.output_language ? 1 : 0) +
    scope.tags.length + methodChosen;
  // The heading already names the type of grading, so it alone opens no panel.
  const [filtersOpen, setFiltersOpen] = useState(extraFilters > methodChosen);
  const filtersId = useId();
  const hasFilters = hasScopeFilters(scope) || Boolean(query || task || methodChosen);
  const me = useMyAssignments();
  // A signed-in person who is not an admin and finds no human grading
  // evaluation is most likely a new evaluator waiting to be added.
  const awaitingAssignment = me.known && !me.isAdmin && method === "human" && !hasFilters;
  const tasks = taskChoices(options.data?.tasks, { inUseOnly: true }).map(({ id, label }) => ({ id, label }));
  if (task && !tasks.some((option) => option.id === task)) tasks.push({ id: task, label: taskLabel(task) });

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
    setParams(method === "script" ? { method } : {}, { replace: true });
  }

  return (
    <PlatformPage>
      <PageHeading
        title={t(method === "script" ? "site.testAIs.script.button" : "platform.shared.evaluateAIs")}
        description={t(method === "script" ? "site.testAIs.submitText" : "platform.evaluate.subtitle")}
        action={
          <Link
            className={s.secondaryButton}
            to={createEvaluationLink(scope, task)}
            aria-label={t("platform.shared.createEvaluation")}
          >
            <Plus size={17} aria-hidden="true" />
            <span className="sm:hidden">{t("platform.shared.create")}</span><span className="hidden sm:inline">{t("platform.shared.createEvaluation")}</span>
          </Link>
        }
      />
      {method !== "script" && <p className="-mt-2 mb-4 text-sm">
        <Link to="/about#examiners" className="font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300">
          {t("site.common.scholars")}
        </Link>
      </p>}
      {isAuthenticated && method === "human" && !focusedId && !hasFilters && (
        <>
          <MyAssignments />
          <ContinueVoting />
        </>
      )}
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label={t("platform.tasks.label")}>
        {(method === "script" ? [...PRIMARY_TASKS, "ocr", "transcription"] : PRIMARY_TASKS).map(id => (
          <button key={id} type="button" aria-pressed={task === id}
            className={task === id ? s.primaryButton : s.secondaryButton}
            onClick={() => updateParam("task", task === id ? "" : id)}>
            {taskLabel(id)}
          </button>
        ))}
      </div>
      <div className="mb-5 space-y-3">
        {/* One row: search, the task, more filters. A dropdown, not a row of
            buttons, so many tasks never push the evaluations down. */}
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-0 basis-full sm:basis-0 sm:flex-1">
            <Search size={18} className="pointer-events-none absolute left-3 top-3.5 text-neutral-500" aria-hidden="true" />
            <input
              className={`${s.input} pl-10`}
              type="search"
              aria-label={t("platform.evaluate.searchLabel")}
              placeholder={t("platform.evaluate.searchLabel")}
              value={query}
              onChange={(event) => updateParam("q", event.target.value)}
            />
          </div>
          <select
            className={`${s.input} min-w-0 flex-1 sm:w-56 sm:flex-none`}
            aria-label={t("platform.evaluate.taskLabel")}
            value={task}
            onChange={(event) => updateParam("task", event.target.value)}
          >
            <option value="">{t("platform.tasks.all")}</option>
            {tasks.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
          <button type="button" className={`${s.secondaryButton} shrink-0`} aria-expanded={filtersOpen}
            aria-controls={filtersId} onClick={() => setFiltersOpen(!filtersOpen)}>
            <SlidersHorizontal size={16} aria-hidden="true" />
            {t("platform.find.moreFilters")}
            {extraFilters > 0 && (
              <span className="rounded-full bg-primary-600 px-1.5 text-xs font-semibold text-white dark:bg-primary-400 dark:text-neutral-950">
                <span aria-hidden="true">{extraFilters}</span>
                <span className="sr-only">{t("platform.find.filtersOn", { count: extraFilters })}</span>
              </span>
            )}
          </button>
        </div>
        {filtersOpen && (
          <div id={filtersId}>
            <ScopeFilters
              value={scope}
              options={options.data}
              leadingFilter={
                <div>
                  <label htmlFor={`${filtersId}-method`} className={s.label}>{t("platform.methods.tabsLabel")}</label>
                  <select
                    id={`${filtersId}-method`}
                    className={s.input}
                    aria-label={t("platform.methods.filterLabel")}
                    value={method}
                    onChange={(event) => updateParam("method", event.target.value === "human" ? "" : event.target.value)}
                  >
                    <option value="human">{methodLabel("human")}</option>
                    <option value="ai">{methodLabel("ai")}</option>
                    <option value="script">{methodLabel("script")}</option>
                  </select>
                </div>
              }
              onChange={(next) => {
                rememberLanguageChange(scope, next);
                const updated = applyScopeToParams(params, next);
                updated.delete("evaluation");
                updated.delete("page");
                setParams(updated, { replace: true });
              }}
            />
          </div>
        )}
        {hasFilters && (
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-neutral-600 dark:text-neutral-400" aria-live="polite">
            {task && !evaluations.loading && evaluations.total > 0 && (
              <span>{t("platform.evaluate.showingTask", {
                count: evaluations.total,
                task: tasks.find((option) => option.id === task)?.label ?? taskLabel(task),
              })}</span>
            )}
            <button type="button" className={`${s.textButton} !min-h-0 !px-0 !py-1`} onClick={clearFilters}>
              {t("platform.filters.clear")}
            </button>
          </p>
        )}
      </div>
      {focusedId && (
        <section aria-labelledby="selected-evaluation" className="mb-10">
          <h2 id="selected-evaluation" className="mb-3 text-lg font-semibold">
            {t("platform.evaluate.selected")}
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
                  {t("platform.evaluate.methodUnavailable", { name: focused.data.name })}
                </p>
              ))}
          </QueryState>
        </section>
      )}
      <div ref={evaluations.top} className="scroll-mt-20 lg:scroll-mt-6" />
      {focusedId && (
        <h2 className="mb-3 text-lg font-semibold">{t("platform.shared.otherEvaluations")}</h2>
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
              className={`sharp-grid transition-opacity sm:grid-cols-2 ${evaluations.changing ? "opacity-50" : ""}`}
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
            <Pagination label={t("platform.evaluate.pagesLabel")} {...evaluations.pagination} />
          </>
        ) : focusedId && !hasFilters ? (
          <p className={s.muted}>{t("platform.evaluate.noOthers")}</p>
        ) : (
          <EmptyState
            title={hasFilters
              ? t("platform.evaluate.emptyTitle", { context: method })
              : awaitingAssignment
              ? t("platform.evaluate.awaitingTitle")
              : t("platform.evaluate.noneTitle", { context: method })}
            description={hasFilters
              ? t("platform.evaluate.emptyDescription")
              : awaitingAssignment
              ? t("platform.evaluate.awaitingDescription")
              : t("platform.evaluate.noneDescription")}
            action={
              <>
                {awaitingAssignment && me.email && (
                  <div className="basis-full">
                    <CopyEmail email={me.email} />
                  </div>
                )}
                {hasFilters && (
                  <button
                    type="button"
                    className={s.secondaryButton}
                    onClick={clearFilters}
                  >
                    {t("platform.shared.allEvaluations")}
                  </button>
                )}
                {/* A builder whose kind of work has no test yet: the team can help to start one. */}
                {method === "script" && <Link className={s.primaryButton} to="/evaluations/help">{t("site.tabs.help")}</Link>}
                <Link
                  className={awaitingAssignment || method === "script" ? s.secondaryButton : s.primaryButton}
                  to={createEvaluationLink(scope, task)}
                >
                  <Plus size={17} aria-hidden="true" />
                  {awaitingAssignment ? t("platform.evaluate.createOwn") : t("platform.shared.createEvaluation")}
                </Link>
              </>
            }
          />
        )}
      </QueryState>
    </PlatformPage>
  );
}
