import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { contributionsApi as api } from "../../api/contributions";
import { findUiLanguage } from "../../i18n/languages";
import type { SkillCollection } from "../../types/contributions";
import type { TermNames } from "../../types/platform";
import { filledNames } from "../platform/termNames";
import { FormFeedback } from "./FormUI";
import { formStyles as s } from "./formUtils";
import { TermNamesFields } from "./TermNamesFields";

/** What the collection dropdowns choose to make a new one. */
export const NEW_COLLECTION = "new";

/** The names of a new collection, or of ``collection`` to change them. */
export function SkillCollectionForm({ title, collection, onSaved, onCancel }: {
  title: string;
  collection?: SkillCollection;
  onSaved: (collection: SkillCollection) => void;
  onCancel: () => void;
}) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [names, setNames] = useState<TermNames>(collection?.names ?? {});
  // Start with the reader's language, or the one the name is in.
  const [primary] = useState(() => !collection || collection.names[i18n.language] ? i18n.language : Object.keys(collection.names)[0]);
  const save = useMutation({
    mutationFn: () => collection
      ? api.renameSkillCollection(collection.id, filledNames(names))
      : api.createSkillCollection(filledNames(names)),
    onSuccess: onSaved,
  });
  const empty = !Object.keys(filledNames(names)).length;
  return (
    <form aria-labelledby={`${id}-title`} className="space-y-4 border-t border-neutral-200 bg-neutral-50 px-5 py-4 sm:px-6 dark:border-neutral-700 dark:bg-neutral-800/50"
      onSubmit={event => { event.preventDefault(); if (!empty && !save.isPending) save.mutate(); }}>
      <div>
        <h3 id={`${id}-title`} className="font-semibold [overflow-wrap:anywhere]">{title}</h3>
        <p className={s.hint}>{t("studio.admin.skills.collections.namesHint")}</p>
      </div>
      <TermNamesFields value={names} onChange={setNames} primary={primary} label={findUiLanguage(primary)?.nativeName ?? primary}
        allOpen autoFocus disabled={save.isPending} />
      <FormFeedback error={save.error} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={s.primary} disabled={empty || save.isPending}>
          {save.isPending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
          {collection ? t("studio.admin.skills.collections.save") : t("studio.admin.skills.collections.create")}
        </button>
        <button type="button" className={s.secondary} disabled={save.isPending} onClick={onCancel}>{t("common.cancel")}</button>
      </div>
    </form>
  );
}
