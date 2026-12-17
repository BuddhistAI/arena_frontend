import PersonalStudio from "../components/studio/PersonalStudio";
import { caseLabel } from "../components/platform/platformUtils";
import GeneratePredictions from "../components/studio/GeneratePredictions";
import {UserAdmin} from "../components/studio/UserAdmin";
import {Wallet, FundingAdmin, EvaluationFunding} from "../components/studio/Funding";
import { useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Cpu,
  FileUp,
  FlaskConical,
  Globe2,
  Layers,
  LoaderCircle,
  LockKeyhole,
  Plus,
  Search,
  Save,
  Settings2,
  Sparkles,
  Users,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/use-auth-hook";
import { useCurrentUser } from "../hooks/useUsers";
import { contributionsApi } from "../api/contributions";
import type { ManagedEvaluation } from "../types/contributions";
import {
  PlatformPage,
  PageHeading,
  QueryState,
  EmptyState,
} from "../components/platform/PlatformUI";
import {
  methodLabel,
  languageSummary,
  taskLabel,
} from "../components/platform/platformUtils";
import {
  BackToStudio,
  FormFeedback,
  SignInNotice,
} from "../components/studio/FormUI";
import { formStyles } from "../components/studio/formUtils";
import { EvaluationResultStatus } from "../components/platform/EvaluationResultStatus";
import EvaluationSetupForm from "../components/studio/EvaluationSetupForm";
import TestCasesPanel from "../components/studio/TestCasesPanel";
import TeamPanel from "../components/studio/TeamPanel";
import AiRunsPanel from "../components/studio/AiRunsPanel";
import BenchmarkSetup from "../components/studio/BenchmarkSetup";

function StudioOverview() {
  const { isAuthenticated, currentUser } = useAuth();
  const user = useCurrentUser();
  const [query, setQuery] = useState("");
  const mine = useInfiniteQuery({
    queryKey: ["platform", "studioMine", currentUser?.id, query],
    queryFn: ({ pageParam }) =>
      contributionsApi.evaluationPage(true, pageParam, query),
    initialPageParam: 0,
    getNextPageParam: (page, _pages, offset) =>
      page.items.length && offset + page.items.length < (page.total || 0)
        ? offset + page.items.length
        : undefined,
    select: (data) => data.pages.flatMap((page) => page.items),
    enabled: isAuthenticated,
    retry: 1,
  });
  const items = mine.data || [];
  return (
    <>
      <PageHeading
        title="Studio"
        action={
          <Link to="/studio?action=create" className={formStyles.primary}>
            <Plus className="size-4" aria-hidden />
            Create an evaluation
          </Link>
        }
      />
      <nav aria-label="Studio shortcuts" className="mb-6 flex flex-wrap gap-2">
        {isAuthenticated && (
          <Link to="/studio?action=wallet" className={formStyles.secondary}>
            <Cpu className="size-4" aria-hidden />
            My models, API keys and credits
          </Link>
        )}
        <Link to="/studio?action=personal" className={formStyles.secondary}>
          <LockKeyhole className="size-4" aria-hidden />
          Compare my Claude
        </Link>
        <Link to="/studio?action=create&source=skill" className={formStyles.secondary}>
          <Sparkles className="size-4" aria-hidden />
          Test a prompt or skill
        </Link>
        <Link to="/studio?action=contribute" className={formStyles.secondary}>
          <FileUp className="size-4" aria-hidden />
          Contribute questions or examples
        </Link>
      </nav>
      {isAuthenticated && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">Your evaluations</h2>
          <Link to="/my-submissions" className={formStyles.quiet}>
            Your submissions
          </Link>
        </div>
      )}
      {isAuthenticated && (items.length > 0 || query) && (
        <div className="relative mb-4">
          <Search
            className="absolute left-3.5 top-3.5 size-4 text-neutral-400"
            aria-hidden
          />
          <input
            type="search"
            maxLength={300}
            aria-label="Search your evaluations"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your evaluations"
            className={`${formStyles.input} pl-10`}
          />
        </div>
      )}
      {!isAuthenticated ? (
        <SignInNotice action="create an evaluation" />
      ) : (
        <QueryState
          loading={mine.isLoading}
          error={mine.error}
          onRetry={() => void mine.refetch()}
        >
          {!items.length ? (
            <EmptyState
              title={
                query
                  ? "No matching evaluations"
                  : "Your first evaluation starts here"
              }
              description={
                query
                  ? "Try another task or evaluation name."
                  : "Your drafts and published evaluations will appear here."
              }
              icon={<FlaskConical className="size-6" aria-hidden />}
            />
          ) : (
            <ul className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-700 dark:border-neutral-700 dark:bg-neutral-900">
              {items.map((evaluation) => (
                <li
                  key={evaluation.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold">
                        <Link
                          to={`/studio?evaluation=${encodeURIComponent(evaluation.id)}`}
                          className="hover:text-primary-700 hover:underline dark:hover:text-primary-300"
                        >
                          {evaluation.name}
                          {(evaluation.revision || 1) > 1
                            ? ` · v${evaluation.revision}`
                            : ""}
                        </Link>
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs ${evaluation.status === "published" ? "bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-300" : "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400"}`}
                      >
                        {evaluation.status === "published"
                          ? "Published"
                          : evaluation.status === "archived"
                            ? "Archived"
                            : "Draft"}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                      {taskLabel(evaluation.task)} ·{" "}
                      {languageSummary(evaluation)}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
                      <span>
                        {evaluation.methods.map(methodLabel).join(" · ")}
                      </span>
                      <span>
                        {evaluation.dataset_case_count ??
                          evaluation.question_count}{" "}
                        {caseLabel(evaluation).toLowerCase()}
                      </span>
                    </div>
                    <EvaluationResultStatus task={evaluation.task} summary={evaluation.result_summary} canViewResults={evaluation.can_view_results} className="mt-3" />
                  </div>
                  <Link
                    to={`/studio?evaluation=${encodeURIComponent(evaluation.id)}`}
                    className={`${formStyles.secondary} shrink-0`}
                  >
                    {evaluation.status === "draft"
                      ? "Continue setup"
                      : "Manage evaluation"}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {mine.hasNextPage && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                disabled={mine.isFetchingNextPage}
                onClick={() => void mine.fetchNextPage()}
                className={formStyles.secondary}
              >
                {mine.isFetchingNextPage ? "Loading…" : "Load more evaluations"}
              </button>
            </div>
          )}
        </QueryState>
      )}
      <div className="mt-6 flex flex-wrap gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-700">
        <Link to="/resources?type=guides&q=GEPA" className={formStyles.quiet}>Explore the guides</Link>
        <Link to="/resources?type=workflows&suggest=1&kind=workflow" className={formStyles.quiet}>Share a workflow</Link>
      </div>
      {isAuthenticated && user.data?.data?.role === "admin" && (
        <div className="mt-6 flex flex-wrap gap-2 text-sm">
          <Link to="/admin/arena-challenges" className={formStyles.quiet}>
            Manage existing arenas
          </Link>
          <Link to="/admin/create-challenge" className={formStyles.quiet}>
            Advanced benchmark creation
          </Link>
          <Link to="/admin/arena-battles" className={formStyles.quiet}>
            Battle oversight
          </Link>
        </div>
      )}
    </>
  );
}

function ContributionChooser() {
  const { currentUser } = useAuth();
  const [query, setQuery] = useState("");
  const evaluations = useInfiniteQuery({
    queryKey: ["platform", "contributionChooser", currentUser?.id, query],
    queryFn: ({ pageParam }) =>
      contributionsApi.evaluationPage(false, pageParam, query),
    initialPageParam: 0,
    getNextPageParam: (page, _pages, offset) =>
      page.items.length && offset + page.items.length < (page.total || 0)
        ? offset + page.items.length
        : undefined,
    select: (data) => data.pages.flatMap((page) => page.items),
    retry: 1,
  });
  const items =
    evaluations.data?.filter(
      (evaluation) => evaluation.can_participate || evaluation.can_manage,
    ) || [];
  return (
    <>
      <BackToStudio />
      <PageHeading
        title="Contribute questions or examples"
      />
      <div className="relative mb-5">
        <Search
          className="absolute left-3.5 top-3.5 size-4 text-neutral-400"
          aria-hidden
        />
        <input
          type="search"
          maxLength={300}
          aria-label="Find an evaluation to contribute to"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by task, language, or topic"
          className={`${formStyles.input} pl-10`}
        />
      </div>
      <QueryState
        loading={evaluations.isLoading}
        error={evaluations.error}
        onRetry={() => void evaluations.refetch()}
      >
        {items.length > 0 ? (
          <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-700 dark:border-neutral-700 dark:bg-neutral-900">
            {items.map((evaluation) => (
              <li
                key={evaluation.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <h2 className="font-semibold">{evaluation.name}</h2>
                  <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                    {languageSummary(evaluation)} ·{" "}
                    {evaluation.methods.map(methodLabel).join(" · ")}
                  </p>
                </div>
                <Link
                  className={formStyles.secondary}
                  to={`/studio?evaluation=${encodeURIComponent(evaluation.id)}&action=contribute`}
                >
                  <Plus className="size-4" aria-hidden />
                  Add an example
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No matching evaluations"
            description="Try a shorter search."
            icon={<Layers className="size-6" aria-hidden />}
            action={
              <Link to="/studio?action=create" className={formStyles.secondary}>
                Create an evaluation
              </Link>
            }
          />
        )}
        {evaluations.hasNextPage && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              disabled={evaluations.isFetchingNextPage}
              onClick={() => void evaluations.fetchNextPage()}
              className={formStyles.secondary}
            >
              {evaluations.isFetchingNextPage
                ? "Loading…"
                : "Load more evaluations"}
            </button>
          </div>
        )}
      </QueryState>
    </>
  );
}

function EvaluationWorkspace({ id, action }: { id: string; action: string }) {
  const { currentUser, isAuthenticated } = useAuth();
  const username = useCurrentUser().data?.data?.username;
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [setupDirty, setSetupDirty] = useState(false);
  const [setupRevision, setSetupRevision] = useState(0);
  const discardSetup = () => {
    setSetupDirty(false);
    setSetupRevision((value) => value + 1);
  };
  const [setupSaving, setSetupSaving] = useState(false);
  const evaluationQuery = useQuery({
    queryKey: ["platform", "studioEvaluation", currentUser?.id, id],
    queryFn: () => contributionsApi.evaluation(id, isAuthenticated),
    retry: 1,
  });
  const publish = useMutation({
    mutationFn: () => contributionsApi.publishEvaluation(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["platform"] });
    },
  });
  const save = (evaluation: ManagedEvaluation) => {
    queryClient.setQueryData(
      ["platform", "studioEvaluation", currentUser?.id, id],
      evaluation,
    );
  };
  const setAction = (nextAction: string) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.set("action", nextAction);
      next.delete("created");
      return next;
    });
  const evaluation = evaluationQuery.data;
  // Admins manage every evaluation, but only its owner may fund it.
  const owns = Boolean(username) && evaluation?.publisher === username;
  const selected = evaluation?.can_manage
    ? ["contribute", "team", "run"].includes(action)
      ? action
      : "manage"
    : action === "run" && evaluation?.can_view_results
      ? "run"
      : "contribute";
  const publicationNeeds = evaluation
    ? [
        ...(evaluation.methods.length !== 1 ? ["Choose one evaluation method and save the setup."] : []),
        ...((evaluation.methods.includes("human") ||
          evaluation.methods.includes("ai")) &&
        (((evaluation.methods.includes("ai") ? evaluation.model_ids : evaluation.configurations ?? evaluation.model_ids)?.length || 0) < 2 ||
          (!evaluation.prompt && !evaluation.skill_url))
          ? ["Save instructions and choose at least two participants for human voting or two models for AI voting."]
          : []),
        ...(evaluation.methods.includes("ai") &&
        (!evaluation.judge_model_ids?.length || !evaluation.rubric)
          ? ["Choose the AI judges and judging criteria."]
          : []),
        ...(evaluation.methods.includes("script") && !evaluation.benchmark_id
          ? [evaluation.scorer ? "Attach the scoring files." : "Choose a scoring method, then attach the scoring files."]
          : []),
      ]
    : [];
  return (
    <>
      <BackToStudio />
      <QueryState
        loading={evaluationQuery.isLoading}
        error={evaluationQuery.error}
        onRetry={() => void evaluationQuery.refetch()}
      >
        {evaluation && (
          <>
            <PageHeading
              title={`${evaluation.name}${(evaluation.revision || 1) > 1 ? ` · v${evaluation.revision}` : ""}`}
              description={
                evaluation.description ||
                `${taskLabel(evaluation.task)} · ${languageSummary(evaluation)}`
              }
              action={
                evaluation.can_manage && setupDirty ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      form="evaluation-setup-form"
                      disabled={setupSaving}
                      className={formStyles.primary}
                    >
                      <Save className="size-4" aria-hidden />
                      {setupSaving ? "Saving setup…" : "Save setup changes"}
                    </button>
                    <button
                      type="button"
                      className={formStyles.secondary}
                      disabled={setupSaving}
                      onClick={() => {
                        if (window.confirm("Discard unsaved evaluation changes?")) discardSetup();
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                ) : evaluation.can_manage && evaluation.status === "draft" ? (
                  <button
                    type="button"
                    onClick={() => publish.mutate()}
                    disabled={publish.isPending || publicationNeeds.length > 0}
                    className={formStyles.primary}
                  >
                    {publish.isPending ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-hidden
                      />
                    ) : evaluation.participant_access === "team" ? (
                      <LockKeyhole className="size-4" aria-hidden />
                    ) : (
                      <Globe2 className="size-4" aria-hidden />
                    )}
                    Publish evaluation
                  </button>
                ) : evaluation.status === "published" ? (
                  <Link
                    to={`/evaluate?evaluation=${encodeURIComponent(evaluation.id)}&method=${evaluation.methods[0]}`}
                    className={formStyles.secondary}
                  >
                    Open evaluation
                  </Link>
                ) : undefined
              }
            />
            <div className="mb-5 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                {evaluation.status === "draft"
                  ? "Draft"
                  : evaluation.status === "published"
                    ? "Published"
                    : "Archived"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2.5 py-1 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                {evaluation.participant_access === "team" ? (
                  <LockKeyhole className="size-3" aria-hidden />
                ) : (
                  <Users className="size-3" aria-hidden />
                )}
                {evaluation.participant_access === "team"
                  ? "Assigned reviewers"
                  : evaluation.methods.includes("human") ? "Open voting" : "Open participation"}
              </span>
              <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                {evaluation.status === "draft" ? "Public when published" : evaluation.result_visibility === "public" ? "Public results" : "Results not public"}
              </span>
            </div>
            {params.get("created") === "1" && (
              <div className="mb-5">
                <FormFeedback success="Draft saved. Review your setup and assign reviewers if needed before publishing." />
              </div>
            )}
            {evaluation.can_manage &&
              evaluation.status === "draft" &&
              publicationNeeds.length > 0 && (
                <div className="mb-5 rounded-xl border border-primary-200 bg-primary-50 p-4 text-sm leading-6 text-primary-800 dark:border-primary-900 dark:bg-primary-950/30 dark:text-primary-200">
                  <p className="font-medium">Before publishing</p>
                  <ul className="mt-1 list-inside list-disc">
                    {publicationNeeds.map((need) => (
                      <li key={need}>{need}</li>
                    ))}
                  </ul>
                </div>
              )}
            <div className="mb-5">
              <FormFeedback
                error={publish.error}
                success={
                  publish.isSuccess
                    ? `Evaluation published.${evaluation.methods.includes("ai") ? " AI voting runs can be started separately from the AI runs tab." : " People with access can now participate."}`
                    : undefined
                }
              />
            </div>
            {setupDirty && (
              <p
                role="status"
                className="mb-4 text-sm text-neutral-600 dark:text-neutral-300"
              >
                Save or cancel your changes before switching sections or publishing.
              </p>
            )}
            {evaluation.can_manage && (
              <nav
                className="mb-6 flex flex-wrap gap-2 border-b border-neutral-200 pb-4 dark:border-neutral-700"
                aria-label="Manage evaluation"
              >
                {[
                  { action: "manage", title: "Setup", icon: Settings2 },
                  { action: "contribute", title: caseLabel(evaluation), icon: FileUp },
                  { action: "team", title: "Reviewers", icon: Users },
                  ...(evaluation.methods.includes("ai")
                    ? [{ action: "run", title: "AI runs", icon: Cpu }]
                    : []),
                ].map((tab) => (
                  <button
                    key={tab.action}
                    type="button"
                    aria-current={selected === tab.action ? "page" : undefined}
                    onClick={() => setAction(tab.action)}
                    disabled={setupDirty && selected !== tab.action}
                    className={
                      selected === tab.action
                        ? formStyles.primary
                        : formStyles.secondary
                    }
                  >
                    <tab.icon className="size-4" aria-hidden />
                    {tab.title}
                  </button>
                ))}
              </nav>
            )}
            {selected === "manage" && evaluation.can_manage && (
              <div className="space-y-6">
                {owns && <EvaluationFunding id={evaluation.id}/>}
                <EvaluationSetupForm
                  key={`${evaluation.id}-${setupRevision}`}
                  evaluation={evaluation}
                  onCancel={discardSetup}
                  onSaved={save}
                  onDirtyChange={setSetupDirty}
                  onSavingChange={setSetupSaving}
                />
                {evaluation.methods.includes("script") && (
                  <><BenchmarkSetup evaluation={evaluation} setupDirty={setupDirty} onSaved={save} />
                  {evaluation.status==="published" && evaluation.benchmark_id && <GeneratePredictions id={evaluation.id}/>}</>
                )}
                {evaluation.status === "published" && (
                  <div className="flex flex-wrap gap-3">
                    {evaluation.arena_id &&
                      evaluation.methods.includes("human") && (
                        <Link
                          to={`/arena?arena=${evaluation.arena_id}`}
                          className={formStyles.secondary}
                        >
                          Open human battles
                        </Link>
                      )}
                    <Link
                      to={`/leaderboards?evaluation=${encodeURIComponent(evaluation.id)}&method=${evaluation.methods[0]}`}
                      className={formStyles.secondary}
                    >
                      View leaderboard
                    </Link>
                  </div>
                )}
              </div>
            )}
            {selected === "contribute" && (
              <TestCasesPanel evaluation={evaluation} />
            )}
            {selected === "team" && evaluation.can_manage && (
              <TeamPanel evaluation={evaluation} />
            )}
            {selected === "run" &&
              evaluation.can_view_results &&
              (evaluation.methods.includes("ai") ? (
                <AiRunsPanel evaluation={evaluation} />
              ) : (
                <EmptyState
                  title="AI voting is not enabled"
                  description="This evaluation uses its other selected methods."
                  icon={<Cpu className="size-6" aria-hidden />}
                />
              ))}
          </>
        )}
      </QueryState>
    </>
  );
}

export default function Studio() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, currentUser } = useAuth();
  const viewer = useCurrentUser();
  const evaluationId = params.get("evaluation");
  const action = params.get("action") || "";
  const administration = action === "funding" || action === "users";
  const scopedAction = Boolean(
    evaluationId || action === "personal" || action === "wallet" || administration || action === "create" || action === "contribute",
  );
  return (
    <PlatformPage>
      {!isAuthenticated &&
      scopedAction &&
      !(evaluationId && action === "run") ? (
        <>
          <BackToStudio />
          <PageHeading
            title="Studio"
          />
          <SignInNotice action={action === "personal" ? "compare your Claude" : "contribute"} />
        </>
      ) : action === "personal" ? (
        <>
          <BackToStudio />
          <PageHeading title="Compare my Claude" />
          {currentUser?.id && <PersonalStudio key={currentUser.id} owner={currentUser.id}/>}
        </>
      ) : administration && viewer.data?.data?.role !== "admin" ? (
        <><BackToStudio/><p role="status">{viewer.isLoading?"Checking staff access…":"Administration requires staff access."}</p></>
      ) : action === "wallet" || administration ? (
        <><BackToStudio/><PageHeading title={action === "wallet"?"Models and credits":"Administration"}/>
        {administration && (
          <nav aria-label="Admin sections" className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1 sm:flex dark:bg-neutral-800">
            <Link to="/studio?action=users" aria-current={action === "users" ? "page" : undefined} className="flex min-h-11 items-center justify-center rounded-lg px-1 text-center text-xs font-medium sm:px-3 sm:text-sm aria-[current=page]:bg-primary-600 aria-[current=page]:text-white">Users and access</Link>
            <Link to="/studio?action=funding" aria-current={action === "funding" ? "page" : undefined} className="flex min-h-11 items-center justify-center rounded-lg px-1 text-center text-xs font-medium sm:px-3 sm:text-sm aria-[current=page]:bg-primary-600 aria-[current=page]:text-white">Funding and keys</Link>
          </nav>
        )}
        {action === "users" ? <UserAdmin/> : action === "wallet" ? <Wallet/> : <FundingAdmin/>}</>
      ) : evaluationId ? (
        <EvaluationWorkspace
          key={evaluationId}
          id={evaluationId}
          action={action}
        />
      ) : action === "create" ? (
        <>
          <BackToStudio />
          <PageHeading
            title={
              params.get("source") === "skill"
                ? "Test your skill"
                : "Create an evaluation"
            }
          />
          <EvaluationSetupForm
            preset={params}
            onCancel={() => navigate("/studio", { replace: true })}
            onSaved={(evaluation) =>
              navigate(
                `/studio?evaluation=${encodeURIComponent(evaluation.id)}&action=manage&created=1`,
              )
            }
          />
        </>
      ) : action === "contribute" ? (
        <ContributionChooser />
      ) : (
        <StudioOverview />
      )}
    </PlatformPage>
  );
}
