import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  Check,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/use-auth-hook";
import { useCurrentUser } from "../hooks/useUsers";
import { contributionsApi } from "../api/contributions";
import type {
  ManagedResource,
  ResourceCategory,
  ResourceEntry,
  ResourceSuggestion,
} from "../types/contributions";
import {
  PlatformPage,
  PageHeading,
  EmptyState,
  QueryState,
} from "../components/platform/PlatformUI";
import {
  Field,
  FormFeedback,
  SignInNotice,
} from "../components/studio/FormUI";
import {
  formStyles,
  formatDate,
  safeExternalUrl,
} from "../components/studio/formUtils";
import WorkflowDetails from "../components/resources/WorkflowDetails";
import ResourceEditor from "../components/resources/ResourceEditor";
import ResourceForm, {
  SameLinkWarning,
} from "../components/resources/ResourceForm";
import { CATEGORIES, categoryName } from "../components/resources/resourceUtils";
import { workflowPath } from "../components/resources/workflowUtils";
import { platformLanguageName } from "../components/platform/platformUtils";
import { EXAM_PAPERS, TEST_SETS } from "../data/testSets";

const fold = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();

function ResourceRow({
  resource,
  expanded = false,
  children,
}: {
  resource: ResourceEntry;
  expanded?: boolean;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const url = safeExternalUrl(resource.url);
  const contactUrl = safeExternalUrl(resource.contact);
  return (
    <li className="flex flex-col gap-3 border-b border-neutral-200 py-5 last:border-b-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6 dark:border-neutral-700">
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold leading-6 text-neutral-900 dark:text-neutral-100">
          {resource.workflow ? (
            <Link
              to={workflowPath(resource.id)}
              className="text-primary-700 hover:underline dark:text-primary-300"
            >
              {resource.name}
            </Link>
          ) : url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-primary-700 hover:underline dark:text-primary-300"
            >
              {resource.name}
              <ExternalLink
                className="size-3.5 shrink-0"
                aria-label={t("resources.row.opensInNewTab")}
              />
            </a>
          ) : (
            resource.name
          )}
        </h3>
        <p className="mt-1.5 max-w-3xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          {resource.description}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
          {resource.languages?.length > 0 && (
            <span>
              {resource.languages.map(platformLanguageName).join(" · ")}
            </span>
          )}
          {resource.tags?.map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-neutral-200 px-2 py-0.5 dark:border-neutral-700"
            >
              {tag}
            </span>
          ))}
          {resource.license && (
            <span>
              {t("resources.row.license", { license: resource.license })}
            </span>
          )}
        </div>
        {resource.workflow && (
          <WorkflowDetails resource={resource} shareable expanded={expanded} />
        )}
        {children}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-4 text-sm font-medium text-primary-700 sm:pt-0.5 dark:text-primary-300">
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            {t("resources.row.visit")}
          </a>
        )}
        {resource.links?.map(
          (link) =>
            safeExternalUrl(link.url) && (
              <a
                key={link.url}
                href={safeExternalUrl(link.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {link.label}
              </a>
            ),
        )}
        {contactUrl && contactUrl !== url && (
          <a
            href={contactUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            {t("resources.row.contact")}
          </a>
        )}
      </div>
    </li>
  );
}

function LastEdited({ resource }: { resource: ManagedResource }) {
  const { t } = useTranslation();
  if (!resource.updated_at) return null;
  const date = formatDate(resource.updated_at);
  return (
    <span className="text-xs text-neutral-500 dark:text-neutral-400">
      {resource.updated_by
        ? t("resources.row.lastEditedBy", { name: resource.updated_by, date })
        : t("resources.row.lastEdited", { date })}
    </span>
  );
}

function ArchivedList({
  entries,
  pending,
  onRestore,
}: {
  entries: ManagedResource[];
  pending: boolean;
  onRestore: (resource: ManagedResource) => void;
}) {
  const { t } = useTranslation();
  return (
    <section
      aria-labelledby="archived-resources-title"
      className={formStyles.card}
    >
      <h2
        id="archived-resources-title"
        className="text-lg font-semibold text-neutral-900 dark:text-neutral-100"
      >
        {t("resources.archived.title")}
      </h2>
      {entries.length === 0 ? (
        <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400">
          {t("resources.archived.empty")}
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-neutral-200 dark:divide-neutral-700">
          {entries.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 py-4"
            >
              <div className="min-w-0 flex-1">
                <h3 className="font-medium text-neutral-900 dark:text-neutral-100">
                  {item.name}
                </h3>
                <p className="mt-1 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                  {item.description}
                </p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {categoryName(item.category)} · <LastEdited resource={item} />
                </p>
              </div>
              <button
                type="button"
                disabled={pending}
                className={formStyles.secondary}
                aria-label={t("resources.archived.restoreLabel", {
                  name: item.name,
                })}
                onClick={() => onRestore(item)}
              >
                <ArchiveRestore className="size-4" aria-hidden />
                {t("resources.archived.restore")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SuggestResourceForm({
  initialCategory = "projects",
}: {
  initialCategory?: ResourceCategory;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<ResourceCategory>(initialCategory);
  const isWorkflow = category === "workflows";
  const mutation = useMutation({
    mutationFn: contributionsApi.suggestResource,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["platform", "resourceSuggestions"],
      });
    },
  });
  return (
    <section
      className={formStyles.card}
      aria-labelledby="suggest-resource-title"
    >
      <h2
        id="suggest-resource-title"
        className="text-lg font-semibold text-neutral-900 dark:text-neutral-100"
      >
        {isWorkflow
          ? t("resources.suggest.workflowTitle")
          : t("resources.suggest.resourceTitle")}
      </h2>
      <p className="mt-1 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
        {isWorkflow
          ? t("resources.suggest.workflowIntro")
          : t("resources.suggest.resourceIntro")}
      </p>
      {mutation.isSuccess ? (
        <div className="mt-5 space-y-3">
          <FormFeedback
            success={
              isWorkflow
                ? t("resources.suggest.workflowSuccess")
                : t("resources.suggest.resourceSuccess")
            }
          />
          <button
            type="button"
            className={formStyles.secondary}
            onClick={() => mutation.reset()}
          >
            <Plus className="size-4" aria-hidden />
            {isWorkflow
              ? t("resources.suggest.anotherWorkflow")
              : t("resources.suggest.anotherResource")}
          </button>
        </div>
      ) : (
        <ResourceForm
          category={category}
          onCategoryChange={setCategory}
          pending={mutation.isPending}
          error={mutation.error}
          submitLabel={t("resources.suggest.submit")}
          onSubmit={(request) => mutation.mutate(request)}
        />
      )}
    </section>
  );
}

function SuggestionList({
  review,
  existing = [],
  editing,
  onEdit,
  onSaved,
}: {
  review: boolean;
  existing?: ManagedResource[];
  editing?: string | null;
  onEdit?: (id: string | null) => void;
  onSaved?: (saved: ManagedResource) => void;
}) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const suggestions = useQuery({
    queryKey: [
      "platform",
      "resourceSuggestions",
      currentUser?.id,
      review ? "all" : "mine",
    ],
    queryFn: () => contributionsApi.resourceSuggestions(!review),
    retry: 1,
  });
  const mutation = useMutation({
    mutationFn: ({
      id,
      decision,
    }: {
      id: string;
      decision: "accepted" | "rejected";
    }) => contributionsApi.reviewResource(id, decision, notes[id] || ""),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["platform", "resourceSuggestions"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["platform", "resources"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["platform", "managedResources"],
      });
    },
  });
  const entries = review
    ? suggestions.data?.filter((item) => item.status === "pending")
    : suggestions.data;
  const statusLabel = (item: ResourceSuggestion) =>
    t(
      item.status === "accepted" ||
        item.status === "rejected" ||
        item.status === "archived"
        ? `resources.suggestions.status.${item.status}`
        : "resources.suggestions.status.pending",
    );
  return (
    <section
      aria-labelledby="resource-suggestions-title"
      className={formStyles.card}
    >
      <h2
        id="resource-suggestions-title"
        className="text-lg font-semibold text-neutral-900 dark:text-neutral-100"
      >
        {review
          ? t("resources.suggestions.reviewTitle")
          : t("resources.suggestions.mineTitle")}
      </h2>
      <QueryState
        loading={suggestions.isLoading}
        error={suggestions.error}
        onRetry={() => void suggestions.refetch()}
      >
        {entries?.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-500">
            {review
              ? t("resources.suggestions.reviewEmpty")
              : t("resources.suggestions.mineEmpty")}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-neutral-200 dark:divide-neutral-700">
            {entries?.map((item) => review && editing === item.id && onSaved ? (
              <li key={item.id} className="py-4">
                <ResourceEditor
                  resource={item}
                  existing={existing}
                  onSaved={onSaved}
                  onClose={() => onEdit?.(null)}
                />
              </li>
            ) : (
              <li key={item.id} className="space-y-3 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-medium text-neutral-900 dark:text-neutral-100">
                      {item.name}
                    </h3>
                    <p className="mt-1 text-xs text-neutral-500">
                      {categoryName(item.category)} ·{" "}
                      {formatDate(item.created_at)}
                    </p>
                  </div>
                  <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                    {statusLabel(item)}
                  </span>
                </div>
                <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                  {item.description}
                </p>
                {safeExternalUrl(item.url) && (
                  <a
                    href={safeExternalUrl(item.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 break-all text-sm text-primary-700 hover:underline dark:text-primary-300"
                  >
                    {item.url}
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                  </a>
                )}
                {review && (
                  <SameLinkWarning
                    url={item.url}
                    existing={existing}
                    ownId={item.id}
                  />
                )}
                {item.workflow && <WorkflowDetails resource={item} />}
                {item.review_note && (
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    {t("resources.suggestions.reviewNote", {
                      note: item.review_note,
                    })}
                  </p>
                )}
                {review && (
                  <div className="space-y-3">
                    <Field
                      label={t("resources.suggestions.reviewNoteLabel")}
                      htmlFor={`resource-note-${item.id}`}
                    >
                      <input
                        id={`resource-note-${item.id}`}
                        value={notes[item.id] || ""}
                        onChange={(event) =>
                          setNotes((current) => ({
                            ...current,
                            [item.id]: event.target.value,
                          }))
                        }
                        maxLength={2000}
                        className={formStyles.input}
                      />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={mutation.isPending}
                        className={formStyles.primary}
                        onClick={() =>
                          mutation.mutate({ id: item.id, decision: "accepted" })
                        }
                      >
                        <Check className="size-4" aria-hidden />
                        {t("resources.suggestions.accept")}
                      </button>
                      <button
                        type="button"
                        disabled={mutation.isPending}
                        className={formStyles.secondary}
                        aria-label={t("resources.row.editLabel", {
                          name: item.name,
                        })}
                        onClick={() => onEdit?.(item.id)}
                      >
                        <Pencil className="size-4" aria-hidden />
                        {t("resources.row.edit")}
                      </button>
                      <button
                        type="button"
                        disabled={mutation.isPending}
                        className={formStyles.secondary}
                        onClick={() =>
                          mutation.mutate({ id: item.id, decision: "rejected" })
                        }
                      >
                        {t("resources.suggestions.decline")}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </QueryState>
      <FormFeedback
        error={mutation.error}
        success={
          mutation.isSuccess ? t("resources.suggestions.saved") : undefined
        }
      />
    </section>
  );
}

export default function Resources() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { isAuthenticated, currentUser } = useAuth();
  const user = useCurrentUser();
  const isAdmin = isAuthenticated && user.data?.data?.role === "admin";
  const resources = useQuery({
    queryKey: ["platform", "resources"],
    queryFn: contributionsApi.resources,
    staleTime: 5 * 60_000,
    retry: 1,
  });
  const queryClient = useQueryClient();
  const managed = useQuery({
    queryKey: ["platform", "managedResources", currentUser?.id],
    queryFn: contributionsApi.managedResources,
    enabled: isAdmin,
    retry: 1,
  });
  // One admin form is open at a time: an entry's id, or "new".
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    text: string;
    undo?: ManagedResource;
  } | null>(null);
  const refresh = () =>
    ["resources", "managedResources", "resourceSuggestions"].forEach(
      (key) =>
        void queryClient.invalidateQueries({ queryKey: ["platform", key] }),
    );
  const setStatus = useMutation({
    mutationFn: ({
      resource,
      status,
    }: {
      resource: ManagedResource;
      status: "accepted" | "archived";
    }) => contributionsApi.setResourceStatus(resource.id, status),
    onMutate: () => setNotice(null),
    onSuccess: (saved, { status }) => {
      setNotice(
        status === "archived"
          ? {
              text: t("resources.notice.archived", { name: saved.name }),
              undo: saved,
            }
          : { text: t("resources.notice.listedAgain", { name: saved.name }) },
      );
      refresh();
    },
  });
  const onSaved = (saved: ManagedResource) => {
    setNotice({
      text:
        editing === "new"
          ? t("resources.notice.added", { name: saved.name })
          : t("resources.notice.saved", { name: saved.name }),
    });
    setEditing(null);
    refresh();
  };
  const existing = managed.data || [];
  const typeParam = params.get("type") || "all";
  const category = CATEGORIES.some((item) => item.id === typeParam)
    ? typeParam
    : "all";
  const query = params.get("q") || "";
  const resourceId = params.get("resource");
  const showSuggestions = params.get("suggest") === "1";
  const shareWorkflow = params.get("kind") === "workflow";
  const showReview = isAdmin && params.get("review") === "1";
  const showArchived = isAdmin && params.get("archived") === "1";
  const updateParams = (values: Record<string, string | undefined>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        Object.entries(values).forEach(([key, value]) =>
          value ? next.set(key, value) : next.delete(key),
        );
        return next;
      },
      { replace: true },
    );
  const openEditor = (id: string | null) => {
    setNotice(null);
    setStatus.reset();
    setEditing(id);
    if (id) updateParams({ suggest: undefined, kind: undefined });
  };
  const terms = fold(query).trim().split(/\s+/).filter(Boolean);
  const allMatches = (resources.data?.items || []).filter((item) =>
    terms.every((term) =>
      fold(
        [
          item.name,
          item.description,
          categoryName(item.category),
          ...(item.languages || []),
          ...(item.languages || []).map(platformLanguageName),
          ...(item.tags || []),
          ...(item.workflow
            ? [
                item.workflow.task,
                item.workflow.input_language,
                item.workflow.output_language,
                platformLanguageName(item.workflow.input_language),
                platformLanguageName(item.workflow.output_language),
                ...item.workflow.model_ids,
                ...item.workflow.steps,
              ]
            : []),
        ].join(" "),
      ).includes(term),
    ),
  );
  const matches = resourceId
    ? (resources.data?.items || []).filter((item) => item.id === resourceId)
    : allMatches.filter(
        (item) => category === "all" || item.category === category,
      );
  return (
    <PlatformPage>
      <PageHeading
        title={t("resources.title")}
        action={
          <div className="flex flex-wrap gap-2 max-sm:[&_button]:px-2 max-sm:[&_button]:text-xs max-sm:[&_svg]:hidden">
            {isAdmin ? (
              editing !== "new" && (
                <button
                  type="button"
                  onClick={() => openEditor("new")}
                  className={formStyles.primary}
                >
                  <Plus className="size-4" aria-hidden />
                  {t("resources.page.addResource")}
                </button>
              )
            ) : (
              <>
                {!showSuggestions && (
                  <button
                    type="button"
                    onClick={() =>
                      updateParams({
                        suggest: "1",
                        kind: "workflow",
                        type: "workflows",
                        review: undefined,
                        resource: undefined,
                      })
                    }
                    className={formStyles.primary}
                  >
                    <Plus className="size-4" aria-hidden />
                    {t("resources.page.shareWorkflow")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    updateParams({
                      suggest: showSuggestions ? undefined : "1",
                      review: undefined,
                      kind: undefined,
                      resource: undefined,
                    })
                  }
                  className={formStyles.secondary}
                >
                  {showSuggestions ? (
                    <X className="size-4" aria-hidden />
                  ) : (
                    <Plus className="size-4" aria-hidden />
                  )}
                  {showSuggestions
                    ? t("resources.page.closeSuggest")
                    : t("resources.page.suggest")}
                </button>
              </>
            )}
          </div>
        }
      />
      {resourceId && (
        <div className="mb-5">
          <button
            type="button"
            className={formStyles.secondary}
            onClick={() =>
              updateParams({ resource: undefined, type: undefined, q: undefined })
            }
          >
            {t("resources.page.browseAll")}
          </button>
        </div>
      )}
      {isAdmin && (notice || setStatus.error || managed.error) && (
        <div className="sticky top-3 z-20 mb-5 rounded-lg bg-white shadow-lg dark:bg-neutral-900">
          <FormFeedback
            error={setStatus.error || managed.error}
            success={
              notice && (
                <>
                  {notice.text}{" "}
                  {notice.undo && (
                    <button
                      type="button"
                      className="font-semibold underline"
                      onClick={() =>
                        notice.undo &&
                        setStatus.mutate({
                          resource: notice.undo,
                          status: "accepted",
                        })
                      }
                    >
                      {t("resources.page.undo")}
                    </button>
                  )}
                </>
              )
            }
          />
        </div>
      )}
      {isAdmin && editing === "new" && (
        <div className="mb-7">
          <ResourceEditor
            initialCategory={
              CATEGORIES.find((item) => item.id === category)?.id
            }
            existing={existing}
            onSaved={onSaved}
            onClose={() => openEditor(null)}
          />
        </div>
      )}
      {(showSuggestions || showReview || showArchived) && (
        <div className="mb-7 space-y-5">
          {showSuggestions &&
            (isAuthenticated ? (
              <>
                <SuggestResourceForm
                  initialCategory={shareWorkflow ? "workflows" : "projects"}
                />
                <SuggestionList review={false} />
              </>
            ) : (
              <SignInNotice
                action={
                  shareWorkflow
                    ? t("resources.suggest.signInWorkflow")
                    : t("resources.suggest.signInResource")
                }
              />
            ))}
          {showReview && (
            <SuggestionList
              review
              existing={existing}
              editing={editing}
              onEdit={openEditor}
              onSaved={onSaved}
            />
          )}
          {showArchived && (
            <ArchivedList
              entries={existing.filter((item) => item.status === "archived")}
              pending={setStatus.isPending || managed.isLoading}
              onRestore={(resource) =>
                setStatus.mutate({ resource, status: "accepted" })
              }
            />
          )}
        </div>
      )}
      {!resourceId && (
        <Link
          to="/resources/test-sets"
          className="group mb-6 flex flex-col gap-3 rounded-xl border border-primary-200 bg-primary-50 p-5 transition-colors hover:border-primary-400 sm:flex-row sm:items-center sm:justify-between dark:border-primary-800 dark:bg-primary-950/40 dark:hover:border-primary-600"
        >
          <span className="flex items-start gap-3">
            <BookOpen className="mt-0.5 size-5 shrink-0 text-primary-700 dark:text-primary-300" aria-hidden />
            <span>
              <span className="block font-semibold text-neutral-900 dark:text-neutral-100">
                {t("testSets.cardTitle")}
              </span>
              <span className="mt-1 block text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                {t("testSets.cardBody", { sets: TEST_SETS.length, papers: EXAM_PAPERS.length })}
              </span>
            </span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-primary-700 group-hover:underline dark:text-primary-300">
            {t("testSets.cardLink")} →
          </span>
        </Link>
      )}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-3.5 size-5 text-neutral-400"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(event) =>
            updateParams({
              q: event.target.value || undefined,
              resource: undefined,
            })
          }
          placeholder={t("resources.page.searchPlaceholder")}
          aria-label={t("resources.page.searchPlaceholder")}
          className={`${formStyles.input} pl-11`}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex min-w-0 gap-2 overflow-x-auto pb-1 sm:flex-wrap"
          role="group"
          aria-label={t("resources.page.categoriesLabel")}
        >
          {[{ id: "all", titleKey: "resources.categories.all" }, ...CATEGORIES].map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={category === item.id}
              onClick={() =>
                updateParams({
                  type: item.id === "all" ? undefined : item.id,
                  resource: undefined,
                })
              }
              className={`min-h-11 shrink-0 rounded-full border px-3 py-2 text-sm font-medium transition-colors ${category === item.id ? "border-primary-600 bg-primary-600 text-white" : "border-neutral-200 bg-white text-neutral-600 hover:border-primary-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"}`}
            >
              {t(item.titleKey)}
            </button>
          ))}
        </div>
        {(query || category !== "all") && (
          <button
            type="button"
            onClick={() =>
              updateParams({ q: undefined, type: undefined, resource: undefined })
            }
            className={formStyles.quiet}
          >
            {t("resources.page.clearFilters")}
          </button>
        )}
      </div>
      <div className="my-5 flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-500 dark:text-neutral-400">
        <span aria-live="polite">
          {!resources.isLoading && !resources.error
            ? t("resources.page.count", { count: matches.length })
            : t("resources.page.curated")}
        </span>
        {isAdmin ? (
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() =>
                updateParams({
                  review: showReview ? undefined : "1",
                  archived: undefined,
                  suggest: undefined,
                })
              }
              className="inline-flex items-center gap-1.5 text-primary-700 hover:underline dark:text-primary-300"
            >
              <ShieldCheck className="size-4" aria-hidden />
              {showReview
                ? t("resources.page.closeReview")
                : t("resources.page.reviewSuggestions")}
            </button>
            <button
              type="button"
              onClick={() =>
                updateParams({
                  archived: showArchived ? undefined : "1",
                  review: undefined,
                  suggest: undefined,
                })
              }
              className="inline-flex items-center gap-1.5 text-primary-700 hover:underline dark:text-primary-300"
            >
              <Archive className="size-4" aria-hidden />
              {showArchived
                ? t("resources.page.closeArchived")
                : t("resources.page.viewArchived")}
            </button>
          </div>
        ) : null}
      </div>
      <QueryState
        loading={resources.isLoading}
        error={resources.error}
        onRetry={() => void resources.refetch()}
      >
        {matches.length === 0 ? (
          <EmptyState
            title={
              resourceId
                ? t("resources.empty.unavailableTitle")
                : category === "workflows" && !query
                ? t("resources.empty.noWorkflowsTitle")
                : category === "all" && !query
                ? t("resources.empty.noneTitle")
                : t("resources.empty.noMatchesTitle")
            }
            description={
              resourceId
                ? t("resources.empty.unavailableDescription")
                : category === "workflows" && !query
                ? t("resources.empty.noWorkflowsDescription")
                : category === "all" && !query
                ? t("resources.empty.noneDescription")
                : t("resources.empty.noMatchesDescription")
            }
            icon={<BookOpen className="size-6" aria-hidden />}
            action={
              <div className="flex flex-wrap gap-2">
                {!resourceId && category === "workflows" && !showSuggestions && (
                  <button
                    type="button"
                    className={formStyles.primary}
                    onClick={() =>
                      isAdmin
                        ? openEditor("new")
                        : updateParams({
                            suggest: "1",
                            kind: "workflow",
                            review: undefined,
                          })
                    }
                  >
                    {t("resources.page.shareFirstWorkflow")}
                  </button>
                )}
                {(query || category !== "all" || resourceId) && (
                  <button
                    type="button"
                    className={formStyles.secondary}
                    onClick={() =>
                      updateParams({ q: undefined, type: undefined, resource: undefined })
                    }
                  >
                    {t("resources.page.clearFilters")}
                  </button>
                )}
              </div>
            }
          />
        ) : (
          <div className="space-y-8">
            {CATEGORIES.map((group) => {
              const entries = matches.filter(
                (item) => item.category === group.id,
              );
              return (
                entries.length > 0 && (
                  <section
                    key={group.id}
                    aria-labelledby={`resources-${group.id}`}
                  >
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2
                        id={`resources-${group.id}`}
                        className="text-lg font-semibold text-neutral-900 dark:text-neutral-100"
                      >
                        {t(group.titleKey)}
                      </h2>
                      <span className="text-sm text-neutral-500 dark:text-neutral-400">
                        {entries.length}
                      </span>
                    </div>
                    <ul className="mt-2">
                      {entries.map((entry) => {
                        const own = isAdmin
                          ? existing.find((item) => item.id === entry.id)
                          : undefined;
                        if (own && editing === entry.id)
                          return (
                            <li key={entry.id} className="py-5">
                              <ResourceEditor
                                resource={own}
                                existing={existing}
                                onSaved={onSaved}
                                onClose={() => openEditor(null)}
                              />
                            </li>
                          );
                        return (
                          <ResourceRow
                            key={entry.id}
                            resource={entry}
                            expanded={entry.id === resourceId}
                          >
                            {own && (
                              <div className="-ml-3 mt-1 flex flex-wrap items-center">
                                <button
                                  type="button"
                                  className={formStyles.quiet}
                                  aria-label={t("resources.row.editLabel", {
                                    name: entry.name,
                                  })}
                                  onClick={() => openEditor(entry.id)}
                                >
                                  <Pencil className="size-4" aria-hidden />
                                  {t("resources.row.edit")}
                                </button>
                                <button
                                  type="button"
                                  disabled={setStatus.isPending}
                                  className={formStyles.quiet}
                                  aria-label={t("resources.row.archiveLabel", {
                                    name: entry.name,
                                  })}
                                  onClick={() =>
                                    setStatus.mutate({
                                      resource: own,
                                      status: "archived",
                                    })
                                  }
                                >
                                  <Archive className="size-4" aria-hidden />
                                  {t("resources.row.archive")}
                                </button>
                                <LastEdited resource={own} />
                              </div>
                            )}
                          </ResourceRow>
                        );
                      })}
                    </ul>
                  </section>
                )
              );
            })}
          </div>
        )}
      </QueryState>
      <p className="mt-8 border-t border-neutral-200 pt-5 text-sm leading-6 text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
        {t("resources.page.terms")}
      </p>
    </PlatformPage>
  );
}
