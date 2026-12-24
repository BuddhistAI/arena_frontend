import PersonalStudio from "../components/studio/PersonalStudio";
import { caseCount, caseLabel, programOnly } from "../components/platform/platformUtils";
import GeneratePredictions from "../components/studio/GeneratePredictions";
import {UserAdmin} from "../components/studio/UserAdmin";
import {TermNamesAdmin} from "../components/studio/TermNamesAdmin";
import {SkillsAdmin} from "../components/studio/SkillsAdmin";
import {Wallet, FundingAdmin, EvaluationFunding} from "../components/studio/Funding";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Cpu,
  FlaskConical,
  Layers,
  LockKeyhole,
  Plus,
  Search,
  Save,
  Sparkles,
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
import EvaluationSetupForm from "../components/studio/EvaluationSetupForm";
import TestCasesPanel from "../components/studio/TestCasesPanel";
import TeamPanel from "../components/studio/TeamPanel";
import AiRunsPanel from "../components/studio/AiRunsPanel";
import BenchmarkSetup from "../components/studio/BenchmarkSetup";
import { NextStepPanel } from "../components/studio/NextStepPanel";
import { EvaluationOverview } from "../components/studio/EvaluationOverview";
import { nextStep, nextStepLink, nextStepSummary } from "../components/studio/nextStep";
import { scriptLang } from "../lib/script";
import ChoosePaper from "../components/papers/ChoosePaper";
import { paperPath } from "../components/papers/kinds";
import CommunityInbox from "../components/studio/CommunityInbox";

function StudioOverview() {
  const { t } = useTranslation();
  const { isAuthenticated, currentUser } = useAuth();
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
        title={t("site.tabs.create")}
        action={
          <Link to="/evaluations/new" className={formStyles.primary}>
            <Plus className="size-4" aria-hidden />
            {t("papers.tests.start")}
          </Link>
        }
      />
      {isAuthenticated && (items.length > 0 || query) && (
        <div className="relative mb-4">
          <Search
            className="absolute left-3.5 top-3.5 size-4 text-neutral-400"
            aria-hidden
          />
          <input
            type="search"
            maxLength={300}
            aria-label={t("studio.overview.search")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("studio.overview.search")}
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
                  ? t("studio.noMatches")
                  : t("studio.overview.emptyTitle")
              }
              description={
                query
                  ? t("studio.overview.noMatchesHint")
                  : t("studio.overview.emptyHint")
              }
              icon={<FlaskConical className="size-6" aria-hidden />}
              action={!query && <Link to="/evaluations/new" className={formStyles.primary}>{t("papers.tests.start")}</Link>}
            />
          ) : (
            <ul className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-700 dark:border-neutral-700 dark:bg-neutral-900">
              {items.map((evaluation) => {
                const step = nextStep(evaluation);
                const link = nextStepLink(evaluation, step);
                return (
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
                          lang={scriptLang(evaluation.name)}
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
                          ? t("studio.status.published")
                          : evaluation.status === "archived"
                            ? t("studio.status.archived")
                            : t("studio.status.draft")}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                      {[
                        taskLabel(evaluation.task, evaluation.task_names),
                        languageSummary(evaluation),
                        evaluation.methods.map(methodLabel).join(" · "),
                        caseCount(evaluation.task, evaluation.dataset_case_count ?? evaluation.question_count ?? 0),
                      ].join(" · ")}
                    </p>
                    {/* What it needs next, so the list doubles as a to-do list. */}
                    <p className="mt-2 text-sm font-medium text-neutral-800 dark:text-neutral-200">
                      {nextStepSummary(step)}
                    </p>
                  </div>
                  <Link
                    to={link.to}
                    className={`${formStyles.secondary} shrink-0`}
                  >
                    {link.label}
                  </Link>
                </li>
                );
              })}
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
                {mine.isFetchingNextPage ? t("studio.loading") : t("studio.loadMore")}
              </button>
            </div>
          )}
        </QueryState>
      )}
      {/* Creating comes first; everything else Studio does sits down here. */}
      <nav aria-label={t("studio.overview.shortcuts")} className="mt-8 border-t border-neutral-200 pt-4 dark:border-neutral-700">
        <h2 className="mb-2 text-sm font-semibold text-neutral-700 dark:text-neutral-300">{t("studio.overview.moreTools")}</h2>
        <div className="-ml-3 flex flex-wrap gap-x-1 gap-y-1">
          {isAuthenticated && <Link to="/my-submissions" className={formStyles.quiet}>{t("studio.overview.yourSubmissions")}</Link>}
          {isAuthenticated && (
            <Link to="/studio?action=wallet" className={formStyles.quiet}>
              <Cpu className="size-4" aria-hidden />
              {t("studio.overview.wallet")}
            </Link>
          )}
          <Link to="/studio?action=personal" className={formStyles.quiet}>
            <LockKeyhole className="size-4" aria-hidden />
            {t("studio.compareMyClaude")}
          </Link>
          <Link to="/studio?action=create&source=skill" className={formStyles.quiet}>
            <Sparkles className="size-4" aria-hidden />
            {t("studio.overview.testSkill")}
          </Link>
          <Link to="/what-works?type=guides&q=GEPA" className={formStyles.quiet}>{t("studio.overview.guides")}</Link>
          <Link to="/what-works?type=workflows&suggest=1&kind=workflow" className={formStyles.quiet}>{t("studio.overview.shareWorkflow")}</Link>
        </div>
      </nav>
    </>
  );
}

function ContributionChooser() {
  const { t } = useTranslation();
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
        title={t("studio.contribute.title")}
      />
      <div className="relative mb-5">
        <Search
          className="absolute left-3.5 top-3.5 size-4 text-neutral-400"
          aria-hidden
        />
        <input
          type="search"
          maxLength={300}
          aria-label={t("studio.contribute.searchLabel")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("studio.contribute.searchPlaceholder")}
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
                  <h2 lang={scriptLang(evaluation.name)} className="font-semibold">{evaluation.name}</h2>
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
                  {t("studio.contribute.addExample")}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={t("studio.noMatches")}
            description={t("studio.contribute.noMatchesHint")}
            icon={<Layers className="size-6" aria-hidden />}
            action={
              <Link to="/evaluations/new" className={formStyles.secondary}>
                {t("studio.createEvaluation")}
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
                ? t("studio.loading")
                : t("studio.loadMore")}
            </button>
          </div>
        )}
      </QueryState>
    </>
  );
}

function EvaluationWorkspace({ id, action }: { id: string; action: string }) {
  const { t } = useTranslation();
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
      if (nextAction === "overview") next.delete("action");
      else next.set("action", nextAction);
      next.delete("created");
      return next;
    });
  const evaluation = evaluationQuery.data;
  // Admins manage every evaluation, but only its owner may fund it.
  const owns = Boolean(username) && evaluation?.publisher === username;
  // A manager lands on the Overview, which says what to do next; the long
  // setup form waits under Settings.
  const selected = evaluation?.can_manage
    ? ["manage", "contribute", "team", "run"].includes(action)
      ? action
      : "overview"
    : action === "run" && evaluation?.can_view_results
      ? "run"
      : "contribute";
  const step = evaluation ? nextStep(evaluation) : null;
  const caseTotal = evaluation ? evaluation.dataset_case_count ?? evaluation.question_count : null;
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
                      {setupSaving ? t("studio.workspace.savingSetup") : t("studio.workspace.saveSetup")}
                    </button>
                    <button
                      type="button"
                      className={formStyles.secondary}
                      disabled={setupSaving}
                      onClick={() => {
                        if (window.confirm(t("studio.workspace.discardConfirm"))) discardSetup();
                      }}
                    >
                      {t("common.cancel")}
                    </button>
                  </div>
                ) : !evaluation.can_manage && evaluation.status === "published" ? (
                  <Link
                    to={`/evaluate?evaluation=${encodeURIComponent(evaluation.id)}&method=${evaluation.methods[0]}`}
                    className={formStyles.secondary}
                  >
                    {t("studio.workspace.open")}
                  </Link>
                ) : undefined
              }
            />
            {/* One quiet line instead of a row of badges. */}
            {/* The description is told once, under Overview. */}
            <p className="-mt-3 mb-5 text-sm text-neutral-500 dark:text-neutral-400">
              {[
                evaluation.status === "draft"
                  ? t("studio.status.draft")
                  : evaluation.status === "published"
                    ? t("studio.status.published")
                    : t("studio.status.archived"),
                evaluation.participant_access === "team"
                  ? t(programOnly(evaluation) ? "studio.workspace.access.invited" : "studio.workspace.access.team")
                  : evaluation.methods.includes("human") ? t("studio.workspace.access.openVoting") : t("studio.workspace.access.open"),
                evaluation.status === "draft"
                  ? t("studio.workspace.visibility.whenPublished")
                  : evaluation.result_visibility === "public" ? t("studio.workspace.visibility.public") : t("studio.workspace.visibility.private"),
                `${taskLabel(evaluation.task, evaluation.task_names)} · ${languageSummary(evaluation)}`,
              ].join(" · ")}
              {evaluation.paper && <> · <Link to={paperPath(evaluation.paper.id)} className="underline underline-offset-2 hover:text-primary-700 dark:hover:text-primary-300">{t("papers.answers.fromPaper", { name: evaluation.paper.name })}</Link></>}
            </p>
            {params.get("created") === "1" && evaluation.status === "draft" && (
              <div className="mb-5">
                <FormFeedback success={t("studio.workspace.draftSaved")} />
              </div>
            )}
            <div className="mb-5 empty:hidden">
              <FormFeedback
                error={publish.error}
                success={
                  publish.isSuccess
                    ? evaluation.methods.includes("ai") ? t("studio.workspace.publishedAi") : t("studio.workspace.published")
                    : undefined
                }
              />
            </div>
            {evaluation.can_manage && step && (
              <NextStepPanel
                evaluation={evaluation}
                step={step}
                onTab={setAction}
                onPublish={() => publish.mutate()}
                publishing={publish.isPending}
                disabled={setupDirty}
              />
            )}
            {setupDirty && (
              <p
                role="status"
                className="mb-4 text-sm text-neutral-600 dark:text-neutral-300"
              >
                {t("studio.workspace.unsavedNotice")}
              </p>
            )}
            {evaluation.can_manage && (
              <nav
                className="mb-6 flex gap-1 overflow-x-auto border-b border-neutral-200 dark:border-neutral-700"
                aria-label={t("studio.manageEvaluation")}
              >
                {[
                  { action: "overview", title: t("studio.workspace.tabs.overview") },
                  {
                    action: "contribute",
                    title: caseTotal ? `${caseLabel(evaluation)} (${caseTotal})` : caseLabel(evaluation),
                  },
                  { action: "team", title: t(programOnly(evaluation) ? "studio.workspace.tabs.people" : "studio.workspace.tabs.reviewers") },
                  ...(evaluation.methods.includes("ai")
                    ? [{ action: "run", title: t("studio.workspace.tabs.aiRuns") }]
                    : []),
                  { action: "manage", title: t("studio.workspace.tabs.settings") },
                ].map((tab) => (
                  <button
                    key={tab.action}
                    type="button"
                    aria-current={selected === tab.action ? "page" : undefined}
                    onClick={() => setAction(tab.action)}
                    disabled={setupDirty && selected !== tab.action}
                    className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary-500 disabled:opacity-50 ${
                      selected === tab.action
                        ? "border-primary-600 font-semibold text-neutral-950 dark:border-primary-400 dark:text-neutral-50"
                        : "border-transparent text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                    }`}
                  >
                    {tab.title}
                  </button>
                ))}
              </nav>
            )}
            {selected === "overview" && evaluation.can_manage && (
              <EvaluationOverview evaluation={evaluation} />
            )}
            {selected === "manage" && evaluation.can_manage && (
              <div className="space-y-6">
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
                {/* Rarely changed: under the setup, not in the way of it. */}
                {owns && <EvaluationFunding id={evaluation.id}/>}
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
                  title={t("studio.workspace.aiDisabledTitle")}
                  description={t("studio.workspace.aiDisabledHint")}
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
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, currentUser } = useAuth();
  const viewer = useCurrentUser();
  const evaluationId = params.get("evaluation");
  const action = params.get("action") || "";
  const administration = action === "funding" || action === "users" || action === "names" || action === "inbox" || action === "skills";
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
            title={t("site.tabs.create")}
          />
          <SignInNotice action={action === "personal" ? "compare your Claude" : action === "create" ? "create an evaluation" : "contribute"} />
        </>
      ) : action === "personal" ? (
        <>
          <BackToStudio />
          <PageHeading title={t("studio.compareMyClaude")} />
          {currentUser?.id && <PersonalStudio key={currentUser.id} owner={currentUser.id}/>}
        </>
      ) : administration && viewer.data?.data?.role !== "admin" ? (
        <><BackToStudio/><p role="status">{viewer.isLoading?t("studio.admin.checking"):t("studio.admin.required")}</p></>
      ) : action === "wallet" || administration ? (
        <><BackToStudio/><PageHeading title={action === "wallet"?t("studio.wallet.title"):t("studio.admin.title")}/>
        {administration && (
          <nav aria-label={t("studio.admin.sections")} className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1 sm:flex dark:bg-neutral-800">
            <Link to="/studio?action=users" aria-current={action === "users" ? "page" : undefined} className="flex min-h-11 items-center justify-center rounded-lg px-1 text-center text-xs font-medium sm:px-3 sm:text-sm aria-[current=page]:bg-primary-600 aria-[current=page]:text-white">{t("studio.admin.users")}</Link>
            <Link to="/studio?action=funding" aria-current={action === "funding" ? "page" : undefined} className="flex min-h-11 items-center justify-center rounded-lg px-1 text-center text-xs font-medium sm:px-3 sm:text-sm aria-[current=page]:bg-primary-600 aria-[current=page]:text-white">{t("studio.admin.funding")}</Link>
            <Link to="/studio?action=names" aria-current={action === "names" ? "page" : undefined} className="flex min-h-11 items-center justify-center rounded-lg px-1 text-center text-xs font-medium sm:px-3 sm:text-sm aria-[current=page]:bg-primary-600 aria-[current=page]:text-white">{t("studio.admin.names")}</Link>
            <Link to="/studio?action=inbox" aria-current={action === "inbox" ? "page" : undefined} className="flex min-h-11 items-center justify-center rounded-lg px-1 text-center text-xs font-medium sm:px-3 sm:text-sm aria-[current=page]:bg-primary-600 aria-[current=page]:text-white">{t("site.account.inbox")}</Link>
            <Link to="/studio?action=skills" aria-current={action === "skills" ? "page" : undefined} className="flex min-h-11 items-center justify-center rounded-lg px-1 text-center text-xs font-medium sm:px-3 sm:text-sm aria-[current=page]:bg-primary-600 aria-[current=page]:text-white">{t("studio.admin.skillsTab")}</Link>
          </nav>
        )}
        {action === "users" ? <UserAdmin/> : action === "skills" ? <SkillsAdmin/> : action === "names" ? <TermNamesAdmin/> : action === "inbox" ? <CommunityInbox/> : action === "wallet" ? <Wallet/> : <FundingAdmin/>}</>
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
                ? t("studio.testSkillTitle")
                : t("studio.createEvaluation")
            }
          />
          {/* Skills are for tests graded by people, so only papers people can grade. */}
          <ChoosePaper accepts={(paper) => paper.grading.human}>
            {(paper) => (
              <EvaluationSetupForm
                key={paper.id}
                paper={paper}
                preset={params}
                onCancel={() => navigate("/studio", { replace: true })}
                onSaved={(evaluation) =>
                  navigate(
                    `/studio?evaluation=${encodeURIComponent(evaluation.id)}&action=manage&created=1`,
                  )
                }
              />
            )}
          </ChoosePaper>
        </>
      ) : action === "contribute" ? (
        <ContributionChooser />
      ) : (
        <StudioOverview />
      )}
    </PlatformPage>
  );
}
