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
                aria-label="opens in a new tab"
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
          {resource.license && <span>License: {resource.license}</span>}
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
            Visit resource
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
            Contact
          </a>
        )}
      </div>
    </li>
  );
}

function LastEdited({ resource }: { resource: ManagedResource }) {
  if (!resource.updated_at) return null;
  return (
    <span className="text-xs text-neutral-500 dark:text-neutral-400">
      Last edited{resource.updated_by ? ` by ${resource.updated_by}` : ""} ·{" "}
      {formatDate(resource.updated_at)}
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
  return (
    <section
      aria-labelledby="archived-resources-title"
      className={formStyles.card}
    >
      <h2
        id="archived-resources-title"
        className="text-lg font-semibold text-neutral-900 dark:text-neutral-100"
      >
        Archived resources
      </h2>
      {entries.length === 0 ? (
        <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400">
          Nothing is archived. Archiving hides a resource from visitors, and you
          can restore it here.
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
                aria-label={`Restore ${item.name}`}
                onClick={() => onRestore(item)}
              >
                <ArchiveRestore className="size-4" aria-hidden />
                Restore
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
        {isWorkflow ? "Share a workflow" : "Suggest a resource"}
      </h2>
      <p className="mt-1 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
        {isWorkflow
          ? "Help others reproduce a useful AI setup. You can share the whole workflow here without a website. A maintainer reviews it before publication."
          : "Share a project, tool, dataset, or useful guide. A maintainer reviews suggestions before they appear here."}
      </p>
      {mutation.isSuccess ? (
        <div className="mt-5 space-y-3">
          <FormFeedback
            success={
              isWorkflow
                ? "Your workflow has been submitted for review. It will be listed after a maintainer accepts it."
                : "Your resource suggestion has been submitted for review."
            }
          />
          <button
            type="button"
            className={formStyles.secondary}
            onClick={() => mutation.reset()}
          >
            <Plus className="size-4" aria-hidden />
            {isWorkflow ? "Share another workflow" : "Suggest another resource"}
          </button>
        </div>
      ) : (
        <ResourceForm
          category={category}
          onCategoryChange={setCategory}
          pending={mutation.isPending}
          error={mutation.error}
          submitLabel="Submit for review"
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
    item.status === "accepted"
      ? "Accepted"
      : item.status === "rejected"
        ? "Not accepted"
        : item.status === "archived"
          ? "No longer listed"
          : "Awaiting review";
  return (
    <section
      aria-labelledby="resource-suggestions-title"
      className={formStyles.card}
    >
      <h2
        id="resource-suggestions-title"
        className="text-lg font-semibold text-neutral-900 dark:text-neutral-100"
      >
        {review ? "Resources awaiting review" : "Your suggestions"}
      </h2>
      <QueryState
        loading={suggestions.isLoading}
        error={suggestions.error}
        onRetry={() => void suggestions.refetch()}
      >
        {entries?.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-500">
            {review
              ? "There are no resource suggestions waiting for review."
              : "Your submitted resources will appear here."}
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
                    Review: {item.review_note}
                  </p>
                )}
                {review && (
                  <div className="space-y-3">
                    <Field
                      label="Review note"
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
                        Accept resource
                      </button>
                      <button
                        type="button"
                        disabled={mutation.isPending}
                        className={formStyles.secondary}
                        aria-label={`Edit ${item.name}`}
                        onClick={() => onEdit?.(item.id)}
                      >
                        <Pencil className="size-4" aria-hidden />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={mutation.isPending}
                        className={formStyles.secondary}
                        onClick={() =>
                          mutation.mutate({ id: item.id, decision: "rejected" })
                        }
                      >
                        Decline suggestion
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
        success={mutation.isSuccess ? "Review saved." : undefined}
      />
    </section>
  );
}

export default function Resources() {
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
          ? { text: `“${saved.name}” is archived.`, undo: saved }
          : { text: `“${saved.name}” is listed again.` },
      );
      refresh();
    },
  });
  const onSaved = (saved: ManagedResource) => {
    setNotice({
      text:
        editing === "new"
          ? `“${saved.name}” is now listed.`
          : `Changes to “${saved.name}” are saved.`,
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
        title="Resources"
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
                  Add a resource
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
                    Share a workflow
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
                  {showSuggestions ? "Close suggestion form" : "Suggest a resource"}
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
            Browse all resources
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
                      Undo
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
                  shareWorkflow ? "share a workflow" : "suggest a resource"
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
          placeholder="Search resources"
          aria-label="Search resources"
          className={`${formStyles.input} pl-11`}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex min-w-0 gap-2 overflow-x-auto pb-1 sm:flex-wrap"
          role="group"
          aria-label="Resource categories"
        >
          {[{ id: "all", title: "All" }, ...CATEGORIES].map((item) => (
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
              {item.title}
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
            Clear filters
          </button>
        )}
      </div>
      <div className="my-5 flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-500 dark:text-neutral-400">
        <span aria-live="polite">
          {!resources.isLoading && !resources.error
            ? `${matches.length} ${matches.length === 1 ? "resource" : "resources"}`
            : "Curated resources"}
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
              {showReview ? "Close review" : "Review suggestions"}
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
              {showArchived ? "Close archived" : "View archived"}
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
                ? "This resource is not available"
                : category === "workflows" && !query
                ? "No workflows shared yet"
                : "No matching resources"
            }
            description={
              resourceId
                ? "It may have been removed or the link may be incorrect. Browse the other resources to find a useful setup."
                : category === "workflows" && !query
                ? "Share a useful AI setup so others can learn from your process and try it themselves."
                : "Try a project name, language, task, or topic."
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
                    Share the first workflow
                  </button>
                )}
                <button
                  type="button"
                  className={formStyles.secondary}
                  onClick={() =>
                    updateParams({ q: undefined, type: undefined, resource: undefined })
                  }
                >
                  Clear filters
                </button>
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
                        {group.title}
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
                                  aria-label={`Edit ${entry.name}`}
                                  onClick={() => openEditor(entry.id)}
                                >
                                  <Pencil className="size-4" aria-hidden />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={setStatus.isPending}
                                  className={formStyles.quiet}
                                  aria-label={`Archive ${entry.name}`}
                                  onClick={() =>
                                    setStatus.mutate({
                                      resource: own,
                                      status: "archived",
                                    })
                                  }
                                >
                                  <Archive className="size-4" aria-hidden />
                                  Archive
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
        Check each provider’s terms before reusing a resource.
      </p>
    </PlatformPage>
  );
}
