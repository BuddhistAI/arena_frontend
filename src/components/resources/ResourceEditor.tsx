import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { contributionsApi } from "../../api/contributions";
import type {
  ManagedResource,
  ResourceCategory,
  ResourceEntry,
} from "../../types/contributions";
import { formStyles } from "../studio/formUtils";
import ResourceForm from "./ResourceForm";

/** An admin's form: adds an entry, or edits the one given. */
export default function ResourceEditor({
  resource,
  initialCategory = "projects",
  existing,
  onSaved,
  onClose,
}: {
  resource?: Omit<ResourceEntry, "source">;
  initialCategory?: ResourceCategory;
  existing: ManagedResource[];
  onSaved: (saved: ManagedResource) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [category, setCategory] = useState<ResourceCategory>(
    resource?.category || initialCategory,
  );
  const mutation = useMutation({
    mutationFn: resource
      ? (request: Parameters<typeof contributionsApi.addResource>[0]) =>
          contributionsApi.editResource(resource.id, request)
      : contributionsApi.addResource,
    onSuccess: onSaved,
  });
  return (
    <section className={formStyles.card} aria-labelledby="resource-editor-title">
      <h2
        id="resource-editor-title"
        className="text-lg font-semibold text-neutral-900 dark:text-neutral-100"
      >
        {resource
          ? t("resources.editor.editTitle", { name: resource.name })
          : t("resources.editor.addTitle")}
      </h2>
      {!resource && (
        <p className="mt-1 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
          {t("resources.editor.addIntro")}
        </p>
      )}
      <ResourceForm
        initial={resource}
        category={category}
        onCategoryChange={setCategory}
        existing={existing}
        showLinks
        autoFocus
        pending={mutation.isPending}
        error={mutation.error}
        submitLabel={
          resource ? t("resources.editor.save") : t("resources.editor.add")
        }
        onSubmit={(request) => mutation.mutate(request)}
        onCancel={onClose}
      />
    </section>
  );
}
