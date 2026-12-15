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
  BookOpen,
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
        description="Create evaluations, test your skills, and improve the cases we measure."
        action={
          <Link to="/studio?action=create" className={formStyles.primary}>
            <Plus className="size-4" aria-hidden />
            Create an evaluation
          </Link>
        }
      />
      {isAuthenticated && <Link to="/studio?action=wallet" className={formStyles.secondary+" mb-5"}>My models, API keys and credits</Link>}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        {[
          {
            to: "/studio?action=create",
            icon: FlaskConical,
            title: "Create an evaluation",
            description: "Choose a task, models, and how to judge the results.",
          },
          {
            to: "/studio?action=create&source=skill",
            icon: Sparkles,
            title: "Test a prompt or skill",
            description: "Compare the models using your own instructions.",
          },
          {
            to: "/studio?action=contribute",
            icon: FileUp,
            title: "Add a useful test case",
            description:
              "Help an existing evaluation cover what matters to you.",
          },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={`${formStyles.card} group transition-colors hover:border-primary-300 dark:hover:border-primary-500`}
          >
            <item.icon
              className="mb-4 size-6 text-primary-600 dark:text-primary-400"
              aria-hidden
            />
            <h2 className="text-base font-semibold group-hover:text-primary-700 dark:group-hover:text-primary-300">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
              {item.description}
            </p>
          </Link>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Your evaluations</h2>
        <Link to="/my-submissions" className={formStyles.quiet}>
          Your model and skill submissions
        </Link>
      </div>
      {isAuthenticated && (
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
                  : "Choose Human voting, AI voting, or Script scoring. Everyone can follow published evaluations; choose open voting or assign reviewers."
              }
              icon={<FlaskConical className="size-6" aria-hidden />}
              action={
                <Link
                  to="/studio?action=create"
                  className={formStyles.secondary}
                >
                  <Plus className="size-4" aria-hidden />
                  Create an evaluation
                </Link>
              }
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
                        test cases
                      </span>
                    </div>
                    <EvaluationResultStatus summary={evaluation.result_summary} canViewResults={evaluation.can_view_results} className="mt-3" />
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
      <section className="mt-8 flex flex-col gap-4 rounded-2xl border border-primary-200 bg-primary-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-primary-900 dark:bg-primary-950/30">
        <div className="flex items-start gap-3">
          <BookOpen
            className="mt-1 size-5 shrink-0 text-primary-600 dark:text-primary-400"
            aria-hidden
          />
          <div>
            <h2 className="font-semibold">Learn and share your setup</h2>
            <p className="mt-1 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
              Improve prompts and skills with GEPA, or share a useful workflow
              for others to try.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            to="/resources?type=guides&q=GEPA"
            className={`${formStyles.secondary} shrink-0`}
          >
            Explore the guides
          </Link>
          <Link
            to="/resources?type=workflows&suggest=1&kind=workflow"
            className={formStyles.quiet}
          >
            Share a workflow
          </Link>
        </div>
      </section>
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
        title="Add a useful test case"
        description="Choose the evaluation that your question, passage, or file can help improve."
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
                  Add a test case
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No matching evaluations"
            description="Try a broader search, or create an evaluation for the task you want to test."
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
          ? ["Save instructions and choose at least two configurations for human voting or two models for AI voting."]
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
                <FormFeedback success="Draft saved. Upload your questions or test cases, assign reviewers if needed, and publish when ready. Everyone will be able to follow the evaluation and its results." />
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
                  { action: "contribute", title: "Test cases", icon: FileUp },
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
                <EvaluationFunding id={evaluation.id}/>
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
  const { isAuthenticated } = useAuth();
  const viewer = useCurrentUser();
  const evaluationId = params.get("evaluation");
  const action = params.get("action") || "";
  const administration = action === "funding" || action === "users";
  const scopedAction = Boolean(
    evaluationId || action === "wallet" || administration || action === "create" || action === "contribute",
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
            description="Keep your evaluations, questions, and reviewers in one place."
          />
          <SignInNotice action="contribute" />
        </>
      ) : administration && viewer.data?.data?.role !== "admin" ? (
        <><BackToStudio/><p role="status">{viewer.isLoading?"Checking staff access…":"Administration requires staff access."}</p></>
      ) : action === "wallet" || administration ? (
        <><BackToStudio/><PageHeading title={action === "wallet"?"Models and credits":"Administration"} description={action === "wallet"?"Manage provider access and track generation costs.":"Manage staff access, shared budgets and provider keys."}/>
        {administration && (
          <nav aria-label="Admin sections" className="mb-5 flex flex-wrap gap-2">
            <Link to="/studio?action=users" aria-current={action === "users" ? "page" : undefined} className="rounded-lg px-3 py-2 text-sm font-medium aria-[current=page]:bg-primary-600 aria-[current=page]:text-white">Users and access</Link>
            <Link to="/studio?action=funding" aria-current={action === "funding" ? "page" : undefined} className="rounded-lg px-3 py-2 text-sm font-medium aria-[current=page]:bg-primary-600 aria-[current=page]:text-white">Funding and provider keys</Link>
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
            description="Choose models and voting access, upload your questions, then publish for everyone to follow."
          />
          <EvaluationSetupForm
            preset={params}
            onCancel={() => navigate("/studio", { replace: true })}
            onSaved={(evaluation) =>
              navigate(
                `/studio?evaluation=${encodeURIComponent(evaluation.id)}&action=${evaluation.methods.includes("script") ? "manage" : "contribute"}&created=1`,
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
