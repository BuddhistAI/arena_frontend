import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";
import type { SourceDetails } from "../../types/platform";
import { SOURCE_FIELDS } from "./questionSource";
import { Field } from "./FormUI";
import { formStyles } from "./formUtils";

type Key = keyof SourceDetails;

// Twelve fields at once read as a wall, so they come in three small groups.
// Notes for voters, the institution and the course show first; the exam's
// details wait behind "More source details" unless one is filled in.
const GROUPS: { id: "institution" | "course" | "exam"; keys: Key[]; more?: boolean }[] = [
  { id: "institution", keys: ["tradition", "monastery", "college"] },
  { id: "course", keys: ["subject", "class_level", "textbook_tradition", "texts_covered"] },
  { id: "exam", keys: ["exam_type", "compiled_by", "year", "permission"], more: true },
];

/** Where the questions come from: shown to voters, never to the models. */
export default function SourceDetailsFields({
  value,
  onChange,
  disabled = false,
}: {
  value: SourceDetails;
  onChange: (value: SourceDetails) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const moreId = useId();
  const hidden = GROUPS.filter((group) => group.more).flatMap((group) => group.keys);
  const [showMore, setShowMore] = useState(() => hidden.some((key) => value[key]));
  const field = (key: Key) => {
    const { max, long } = SOURCE_FIELDS.find((item) => item.key === key)!;
    const id = `evaluation-source-${key}`;
    const props = {
      id,
      value: value[key] ?? "",
      maxLength: max,
      disabled,
      placeholder: t(`studioSetup.setup.source.${key}Placeholder`),
      className: formStyles.input,
      onChange: (event: { target: { value: string } }) =>
        onChange({ ...value, [key]: event.target.value }),
    };
    return (
      <div key={key} className={long ? "sm:col-span-3" : undefined}>
        <Field
          label={t(`platform.sourceDetails.fields.${key}`)}
          htmlFor={id}
          hint={key === "voter_notes" ? t("studioSetup.setup.source.voter_notesHint") : undefined}
        >
          {long ? <textarea rows={key === "voter_notes" ? 3 : 2} {...props} /> : <input type="text" {...props} />}
        </Field>
      </div>
    );
  };
  const group = ({ id, keys }: (typeof GROUPS)[number]) => (
    <div key={id} role="group" aria-labelledby={`source-group-${id}`}
      className="min-w-0 border-t border-neutral-200 pt-4 dark:border-neutral-700">
      <h3 id={`source-group-${id}`} className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
        {t(`studioSetup.setup.source.groups.${id}`)}
      </h3>
      <div className="grid gap-3 sm:grid-cols-3">{keys.map(field)}</div>
    </div>
  );
  return (
    <div className="space-y-5">
      {field("voter_notes")}
      {GROUPS.filter((item) => !item.more).map(group)}
      <div>
        <button
          type="button"
          aria-expanded={showMore}
          aria-controls={moreId}
          onClick={() => setShowMore(!showMore)}
          className={`${formStyles.secondary} !min-h-9 !py-1.5 text-sm`}
        >
          <ChevronDown className={`size-4 transition-transform ${showMore ? "rotate-180" : ""}`} aria-hidden />
          {t("studioSetup.setup.source.more")}
        </button>
        <div id={moreId} hidden={!showMore} className="mt-4 space-y-5">
          {GROUPS.filter((item) => item.more).map(group)}
        </div>
      </div>
    </div>
  );
}
