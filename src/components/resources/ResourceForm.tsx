import { useRef, useState, type FormEvent } from "react";
import { Plus, TriangleAlert, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  ManagedResource,
  ResourceCategory,
  ResourceEntry,
  ResourceWriteRequest,
} from "../../types/contributions";
import { platformLanguageName } from "../platform/platformUtils";
import { Field, FormFeedback, SubmitButton } from "../studio/FormUI";
import { formStyles } from "../studio/formUtils";
import {
  CATEGORIES,
  resourceFromForm,
  sameLinkResource,
} from "./resourceUtils";
import WorkflowFormFields from "./WorkflowFormFields";

export function SameLinkWarning({
  url,
  existing,
  ownId,
}: {
  url?: string | null;
  existing: ManagedResource[];
  ownId?: string;
}) {
  const { t } = useTranslation();
  const match = sameLinkResource(url, existing, ownId);
  return (
    <div role="status">
      {match && (
        <p className="mt-1.5 flex items-start gap-2 text-sm leading-6 text-amber-800 dark:text-amber-300">
          <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
          <span>
            {t(
              match.status === "archived"
                ? "resources.form.sameLinkArchived"
                : "resources.form.sameLink",
              { name: match.name },
            )}
          </span>
        </p>
      )}
    </div>
  );
}

function LinkFields({ initial }: { initial: { label: string; url: string }[] }) {
  const { t } = useTranslation();
  const next = useRef(initial.length);
  const [rows, setRows] = useState(() =>
    initial.map((link, id) => ({ id, ...link })),
  );
  return (
    <fieldset className="space-y-3">
      <legend className={formStyles.label}>
        {t("resources.form.extraLinks")}
      </legend>
      <input type="hidden" name="links-shown" value="1" />
      {rows.map((row, index) => (
        <div key={row.id} className="flex items-end gap-2">
          <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_2fr]">
            <input
              name="link-label"
              aria-label={t("resources.form.linkLabel", { number: index + 1 })}
              defaultValue={row.label}
              maxLength={80}
              placeholder={t("resources.form.linkLabelPlaceholder")}
              className={formStyles.input}
            />
            <input
              name="link-url"
              type="url"
              aria-label={t("resources.form.linkAddress", { number: index + 1 })}
              defaultValue={row.url}
              maxLength={2000}
              placeholder="https://"
              className={formStyles.input}
            />
          </div>
          <button
            type="button"
            className={`${formStyles.quiet} shrink-0 px-2`}
            aria-label={t("resources.form.removeLink", { number: index + 1 })}
            onClick={() =>
              setRows((current) => current.filter((item) => item.id !== row.id))
            }
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={rows.length >= 10}
        className={formStyles.secondary}
        onClick={() => {
          const id = next.current++;
          setRows((current) => [...current, { id, label: "", url: "" }]);
        }}
      >
        <Plus className="size-4" aria-hidden />
        {t("resources.form.addLink")}
      </button>
    </fieldset>
  );
}

export default function ResourceForm({
  initial,
  category: chosenCategory,
  onCategoryChange,
  existing,
  showLinks = false,
  autoFocus = false,
  pending,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Omit<ResourceEntry, "source">;
  category: ResourceCategory;
  onCategoryChange: (category: ResourceCategory) => void;
  /** Given to admins, to warn about a link that is already in the directory. */
  existing?: ManagedResource[];
  showLinks?: boolean;
  autoFocus?: boolean;
  pending: boolean;
  error?: unknown;
  submitLabel: string;
  onSubmit: (request: ResourceWriteRequest) => void;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const [validationError, setValidationError] = useState<string | null>(null);
  const [url, setUrl] = useState(initial?.url || "");
  const isWorkflow = chosenCategory === "workflows";
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setValidationError(null);
    try {
      onSubmit(
        resourceFromForm(
          new FormData(event.currentTarget),
          chosenCategory,
          initial,
        ),
      );
    } catch (reason) {
      setValidationError(
        reason instanceof Error
          ? reason.message
          : t("resources.form.checkWorkflow"),
      );
    }
  };
  return (
    <form onSubmit={submit} className="mt-5 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("resources.form.name")} htmlFor="resource-name">
          <input
            id="resource-name"
            name="name"
            required
            autoFocus={autoFocus}
            maxLength={180}
            defaultValue={initial?.name}
            className={formStyles.input}
            placeholder={
              isWorkflow
                ? t("resources.form.workflowNamePlaceholder")
                : t("resources.form.resourceNamePlaceholder")
            }
          />
        </Field>
        <div>
          <Field
            label={
              isWorkflow
                ? t("resources.form.websiteOptional")
                : t("resources.form.website")
            }
            htmlFor="resource-url"
          >
            <input
              id="resource-url"
              name="url"
              type="url"
              required={!isWorkflow}
              maxLength={2000}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              className={formStyles.input}
              placeholder="https://"
            />
          </Field>
          {existing && (
            <SameLinkWarning url={url} existing={existing} ownId={initial?.id} />
          )}
        </div>
        <Field label={t("resources.form.category")} htmlFor="resource-category">
          <select
            id="resource-category"
            name="category"
            value={chosenCategory}
            onChange={(event) =>
              onCategoryChange(event.target.value as ResourceCategory)
            }
            className={formStyles.input}
          >
            {CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {t(item.titleKey)}
              </option>
            ))}
          </select>
        </Field>
        {!isWorkflow && (
          <Field
            label={t("resources.form.languages")}
            htmlFor="resource-languages"
            hint={t("resources.form.languagesHint")}
          >
            <input
              id="resource-languages"
              name="languages"
              maxLength={500}
              defaultValue={initial?.languages
                .map(platformLanguageName)
                .join(", ")}
              className={formStyles.input}
              placeholder={t("resources.form.languagesPlaceholder")}
            />
          </Field>
        )}
      </div>
      <Field
        label={t("resources.form.description")}
        htmlFor="resource-description"
      >
        <textarea
          id="resource-description"
          name="description"
          required
          minLength={10}
          maxLength={3000}
          rows={3}
          defaultValue={initial?.description}
          className={formStyles.input}
        />
      </Field>
      {isWorkflow && (
        <WorkflowFormFields
          initial={initial?.workflow}
          reviewed={!showLinks}
        />
      )}
      <Field
        label={t("resources.form.tags")}
        htmlFor="resource-tags"
        hint={t("resources.form.tagsHint")}
      >
        <input
          id="resource-tags"
          name="tags"
          maxLength={500}
          defaultValue={initial?.tags.join(", ")}
          className={formStyles.input}
          placeholder={t("resources.form.tagsPlaceholder")}
        />
      </Field>
      {showLinks && <LinkFields initial={initial?.links || []} />}
      <details
        open={Boolean(initial?.contact || initial?.license)}
        className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700"
      >
        <summary className="cursor-pointer text-sm font-medium text-neutral-700 dark:text-neutral-200">
          {t("resources.form.contactAndReuse")}
        </summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={t("resources.form.contactPage")} htmlFor="resource-contact">
            <input
              id="resource-contact"
              name="contact"
              type="url"
              maxLength={320}
              defaultValue={initial?.contact || ""}
              className={formStyles.input}
              placeholder="https://"
            />
          </Field>
          <Field label={t("resources.form.license")} htmlFor="resource-license">
            <input
              id="resource-license"
              name="license"
              maxLength={200}
              defaultValue={initial?.license || ""}
              className={formStyles.input}
              placeholder={t("resources.form.licensePlaceholder")}
            />
          </Field>
        </div>
      </details>
      <FormFeedback error={validationError || error} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
        {onCancel && (
          <button
            type="button"
            className={formStyles.secondary}
            onClick={onCancel}
          >
            {t("common.cancel")}
          </button>
        )}
      </div>
    </form>
  );
}
