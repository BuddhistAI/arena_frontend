import { BookOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { QuestionDetails, SourceDetails } from "../types/platform";
import { scriptLang } from "../lib/script";

// Where questions come from, as voters and managers see it. Field labels are
// UI strings (platform.sourceDetails / platform.questionDetails); the values
// are in the evaluation's own language and are shown as typed.

const SOURCE_ORDER: (keyof SourceDetails)[] = [
  "tradition",
  "monastery",
  "college",
  "textbook_tradition",
  "subject",
  "class_level",
  "texts_covered",
  "exam_type",
  "compiled_by",
  "year",
];

/** An evaluation's source and curriculum, with its notes for voters. */
export function SourceDetailsSummary({ details }: { details: SourceDetails | null | undefined }) {
  const { t } = useTranslation();
  if (!details) return null;
  const rows = SOURCE_ORDER.filter((key) => details[key]);
  if (!rows.length && !details.voter_notes) return null;
  return (
    <section
      aria-label={t("platform.sourceDetails.title")}
      className="w-full max-w-xl rounded-xl border border-neutral-200 bg-white p-4 text-start text-sm dark:border-neutral-700 dark:bg-neutral-900"
    >
      <h3 className="mb-2 flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-100">
        <BookOpen className="size-4" aria-hidden />
        {t("platform.sourceDetails.title")}
      </h3>
      {rows.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {rows.map((key) => (
            <div key={key} className="contents">
              <dt className="text-neutral-500 dark:text-neutral-400">{t(`platform.sourceDetails.fields.${key}`)}</dt>
              <dd lang={scriptLang(details[key])} className="break-words text-neutral-900 dark:text-neutral-100">{details[key]}</dd>
            </div>
          ))}
        </dl>
      )}
      {details.voter_notes && (
        <div className="mt-3 border-t border-neutral-200 pt-3 dark:border-neutral-700">
          <p className="mb-1 text-xs font-semibold text-neutral-500">{t("platform.sourceDetails.fields.voter_notes")}</p>
          <p lang={scriptLang(details.voter_notes)} className="whitespace-pre-wrap break-words leading-6 text-neutral-800 dark:text-neutral-200">{details.voter_notes}</p>
        </div>
      )}
    </section>
  );
}

/** One question's details as small labelled chips. Difficulty and marks only
 * where ``showPrivate`` (Studio, for the evaluation's managers). */
export function QuestionDetailsChips({
  details,
  showPrivate = false,
  onLight = false,
  className = "",
}: {
  details: QuestionDetails | null | undefined;
  showPrivate?: boolean;
  /** On a background that stays light in dark mode (the battle banner). */
  onLight?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  if (!details) return null;
  const chips: [string, string][] = [];
  if (details.text_reference) chips.push(["text_reference", details.text_reference]);
  if (details.topic) chips.push(["topic", details.topic]);
  if (details.question_type) chips.push(["question_type", t(`platform.questionDetails.types.${details.question_type}`)]);
  if (showPrivate && details.difficulty)
    chips.push(["difficulty", t(`platform.questionDetails.difficulties.${details.difficulty}`)]);
  if (showPrivate && details.marks != null) chips.push(["marks", String(details.marks)]);
  if (!chips.length) return null;
  return (
    <ul aria-label={t("platform.questionDetails.label")} className={`flex flex-wrap gap-1.5 ${className}`}>
      {chips.map(([key, value]) => (
        <li
          key={key}
          className={`rounded-full px-2.5 py-0.5 text-xs ${
            onLight
              ? "bg-white/70 text-neutral-800"
              : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
          }`}
        >
          <span className={onLight ? "text-neutral-500" : "text-neutral-500 dark:text-neutral-400"}>
            {t(`platform.questionDetails.fields.${key}`)}:{" "}
          </span>
          <span lang={scriptLang(value)}>{value}</span>
        </li>
      ))}
    </ul>
  );
}
