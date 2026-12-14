import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Check,
  ExternalLink,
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
  SubmitButton,
} from "../components/studio/FormUI";
import {
  formStyles,
  formatDate,
  listValues,
  safeExternalUrl,
} from "../components/studio/formUtils";
import WorkflowDetails from "../components/resources/WorkflowDetails";
import WorkflowFormFields from "../components/resources/WorkflowFormFields";
import {
  workflowFromForm,
  workflowPath,
} from "../components/resources/workflowUtils";
import { platformLanguageName } from "../components/platform/platformUtils";

const CATEGORIES: { id: ResourceCategory; title: string; note: string }[] = [
  {
    id: "projects",
    title: "Projects",
    note: "Translation projects and teams to learn from and connect with.",
  },
  {
    id: "tools",
    title: "Tools & skills",
    note: "Models, AI tools, dictionaries, and utilities for Buddhist work.",
  },
  {
    id: "datasets",
    title: "Texts & datasets",
    note: "Source material, text collections, and reusable data. Check each provider’s terms.",
  },
  {
    id: "workflows",
    title: "Workflows",
    note: "Community setups you can read, copy, and adapt for your own work.",
  },
  {
    id: "guides",
    title: "Guides",
    note: "Practical ways to evaluate models, write skills, and improve your results.",
  },
];
const categoryName = (value: string) =>
  CATEGORIES.find((category) => category.id === value)?.title || "Resource";
const fold = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();

function ResourceRow({
  resource,
  expanded = false,
}: {
  resource: ResourceEntry;
  expanded?: boolean;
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

function SuggestResourceForm({
  initialCategory = "projects",
}: {
  initialCategory?: ResourceCategory;
}) {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<ResourceCategory>(initialCategory);
  const [validationError, setValidationError] = useState<string | null>(null);
  const isWorkflow = category === "workflows";
  const mutation = useMutation({
    mutationFn: contributionsApi.suggestResource,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["platform", "resourceSuggestions"],
      });
    },
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;
    setValidationError(null);
    const data = new FormData(event.currentTarget);
    try {
      const workflow = isWorkflow ? workflowFromForm(data) : undefined;
      const url = String(data.get("url") || "").trim();
      const name = String(data.get("name") || "").trim();
      const description = String(data.get("description") || "").trim();
      const tags = listValues(String(data.get("tags") || ""));
      if (!name || description.length < 10)
        throw new Error(
          "Add a name and a description of at least 10 characters.",
        );
      if (tags.length > 30 || tags.some((tag) => tag.length > 80))
        throw new Error(
          "Use up to 30 tags, with no more than 80 characters each.",
        );
      if ((!isWorkflow && !url) || (url && !safeExternalUrl(url)))
        throw new Error(
          "Use a public http or https website or repository link without a password.",
        );
      mutation.mutate({
        name,
        url: url || undefined,
        category,
        description,
        languages: workflow
          ? [...new Set([workflow.input_language, workflow.output_language])]
          : listValues(String(data.get("languages") || "")),
        tags,
        contact: String(data.get("contact") || "").trim() || undefined,
        license: String(data.get("license") || "").trim() || undefined,
        ...(workflow ? { workflow } : {}),
      });
    } catch (error) {
      setValidationError(
        error instanceof Error
          ? error.message
          : "Check the workflow details and try again.",
      );
    }
  };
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
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="resource-name">
              <input
                id="resource-name"
                name="name"
                required
                maxLength={180}
                className={formStyles.input}
                placeholder={
                  isWorkflow
                    ? "Give your workflow a useful name"
                    : "Project or resource name"
                }
              />
            </Field>
            <Field
              label={
                isWorkflow
                  ? "Website or repository (optional)"
                  : "Website or repository"
              }
              htmlFor="resource-url"
            >
              <input
                id="resource-url"
                name="url"
                type="url"
                required={!isWorkflow}
                maxLength={2000}
                className={formStyles.input}
                placeholder="https://"
              />
            </Field>
            <Field label="Category" htmlFor="resource-category">
              <select
                id="resource-category"
                name="category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as ResourceCategory)
                }
                className={formStyles.input}
              >
                {CATEGORIES.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.title}
                  </option>
                ))}
              </select>
            </Field>
            {!isWorkflow && (
              <Field
                label="Languages"
                htmlFor="resource-languages"
                hint="Separate languages with commas."
              >
                <input
                  id="resource-languages"
                  name="languages"
                  maxLength={500}
                  className={formStyles.input}
                  placeholder="Tibetan, English"
                />
              </Field>
            )}
          </div>
          <Field
            label="What does it help people do?"
            htmlFor="resource-description"
          >
            <textarea
              id="resource-description"
              name="description"
              required
              minLength={10}
              maxLength={3000}
              rows={3}
              className={formStyles.input}
            />
          </Field>
          {isWorkflow && <WorkflowFormFields />}
          <Field
            label="Tags"
            htmlFor="resource-tags"
            hint="Traditions, topics, or tasks, separated by commas."
          >
            <input
              id="resource-tags"
              name="tags"
              maxLength={500}
              className={formStyles.input}
              placeholder="Madhyamaka, translation"
            />
          </Field>
          <details className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
            <summary className="cursor-pointer text-sm font-medium text-neutral-700 dark:text-neutral-200">
              Contact and reuse information (optional)
            </summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Public contact page" htmlFor="resource-contact">
                <input
                  id="resource-contact"
                  name="contact"
                  type="url"
                  maxLength={320}
                  className={formStyles.input}
                  placeholder="https://"
                />
              </Field>
              <Field label="License or reuse terms" htmlFor="resource-license">
                <input
                  id="resource-license"
                  name="license"
                  maxLength={200}
                  className={formStyles.input}
                  placeholder="For example, CC BY 4.0"
                />
              </Field>
            </div>
          </details>
          <FormFeedback error={validationError || mutation.error} />
          <SubmitButton pending={mutation.isPending}>
            Submit for review
          </SubmitButton>
        </form>
      )}
    </section>
  );
}

function SuggestionList({ review }: { review: boolean }) {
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
            {entries?.map((item) => (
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
  const { isAuthenticated } = useAuth();
  const user = useCurrentUser();
  const isAdmin = isAuthenticated && user.data?.data?.role === "admin";
  const resources = useQuery({
    queryKey: ["platform", "resources"],
    queryFn: contributionsApi.resources,
    staleTime: 5 * 60_000,
    retry: 1,
  });
  const typeParam = params.get("type") || "all";
  const category = CATEGORIES.some((item) => item.id === typeParam)
    ? typeParam
    : "all";
  const query = params.get("q") || "";
  const resourceId = params.get("resource");
  const showSuggestions = params.get("suggest") === "1";
  const shareWorkflow = params.get("kind") === "workflow";
  const showReview = isAdmin && params.get("review") === "1";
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
        description="Discover projects and resources, and learn from AI workflows shared by the community."
        action={
          <div className="flex flex-wrap gap-2">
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
      {(showSuggestions || showReview) && (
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
          {showReview && <SuggestionList review />}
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
          placeholder="Search projects, workflows, tools, or languages"
          aria-label="Search resources"
          className={`${formStyles.input} pl-11`}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-2"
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
              className={`min-h-10 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${category === item.id ? "border-primary-600 bg-primary-600 text-white" : "border-neutral-200 bg-white text-neutral-600 hover:border-primary-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"}`}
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
          <button
            type="button"
            onClick={() =>
              updateParams({
                review: showReview ? undefined : "1",
                suggest: undefined,
              })
            }
            className="inline-flex items-center gap-1.5 text-primary-700 hover:underline dark:text-primary-300"
          >
            <ShieldCheck className="size-4" aria-hidden />
            {showReview ? "Close review" : "Review suggestions"}
          </button>
        ) : (
          <span>Community workflows & original resources</span>
        )}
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
                      updateParams({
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
                    <p className="mt-1 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                      {group.note}
                    </p>
                    <ul className="mt-2">
                      {entries.map((entry) => (
                        <ResourceRow
                          key={entry.id}
                          resource={entry}
                          expanded={entry.id === resourceId}
                        />
                      ))}
                    </ul>
                  </section>
                )
              );
            })}
          </div>
        )}
      </QueryState>
      <p className="mt-8 border-t border-neutral-200 pt-5 text-sm leading-6 text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
        A curated starting list. Inclusion is separate from an evaluation or
        recommendation; reuse terms belong to each provider.
      </p>
    </PlatformPage>
  );
}
