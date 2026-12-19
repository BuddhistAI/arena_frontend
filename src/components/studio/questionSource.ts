import type { QuestionDetails, SourceDetails } from "../../types/platform";

// Labels: platform.sourceDetails.fields.<field> (the voting page shows the
// same ones); placeholders: studioSetup.setup.source.<field>Placeholder.
// What is typed stays in the evaluation's own language.
export const SOURCE_FIELDS: { key: keyof SourceDetails; max: number; long?: boolean }[] = [
  { key: "tradition", max: 200 },
  { key: "monastery", max: 200 },
  { key: "college", max: 200 },
  { key: "textbook_tradition", max: 200 },
  { key: "subject", max: 200 },
  { key: "class_level", max: 200 },
  { key: "texts_covered", max: 2000, long: true },
  { key: "exam_type", max: 200 },
  { key: "compiled_by", max: 200 },
  { key: "year", max: 40 },
  { key: "permission", max: 2000, long: true },
  { key: "voter_notes", max: 4000, long: true },
];

/** The filled-in fields, trimmed, or null when none are. */
export function compactSourceDetails(details: SourceDetails): SourceDetails | null {
  const filled = Object.fromEntries(
    SOURCE_FIELDS.map(({ key }) => [key, details[key]?.trim()]).filter(([, value]) => value),
  ) as SourceDetails;
  return Object.keys(filled).length ? filled : null;
}

/** What the form holds: marks as typed. */
export type QuestionDetailsInput = Omit<QuestionDetails, "marks"> & { marks?: string };

/** The filled-in details, trimmed, or undefined when none are. */
export function compactQuestionDetails(value: QuestionDetailsInput): QuestionDetails | undefined {
  const details: QuestionDetails = {};
  if (value.text_reference?.trim()) details.text_reference = value.text_reference.trim();
  if (value.topic?.trim()) details.topic = value.topic.trim();
  if (value.question_type) details.question_type = value.question_type;
  if (value.difficulty) details.difficulty = value.difficulty;
  if (value.marks?.trim() && Number.isFinite(Number(value.marks))) details.marks = Number(value.marks);
  return Object.keys(details).length ? details : undefined;
}
