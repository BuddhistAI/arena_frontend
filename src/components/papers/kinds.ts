// The kinds of answers a paper asks for (design: docs/designs/2026-12-22-papers-and-tests.md, 2 and 3).
import { AudioLines, FileImage, Languages, ListChecks, PenLine, Shapes, type LucideIcon } from "lucide-react";
import { platformLanguageName } from "../platform/platformUtils";
import type { Paper, PaperKind } from "../../types/papers";

export const PAPER_KINDS: { id: PaperKind; icon: LucideIcon; task: string | null }[] = [
  { id: "written", icon: PenLine, task: "question_answer" },
  { id: "translations", icon: Languages, task: "translation" },
  { id: "letters", icon: ListChecks, task: "question_answer" },
  { id: "pages", icon: FileImage, task: "ocr" },
  { id: "recordings", icon: AudioLines, task: "transcription" },
  { id: "other", icon: Shapes, task: null },
];

/** The tasks under "Something else". */
export const OTHER_TASKS = ["text_correction", "segmentation", "summarization", "search"];

/** Only a program grades these, so the questions and the correct answers come in one table. */
export const isProgramOnly = (kind: PaperKind) => kind === "letters" || kind === "pages" || kind === "recordings";
export const hasMedia = (kind: PaperKind) => kind === "pages" || kind === "recordings";

export const kindIcon = (kind: PaperKind) => PAPER_KINDS.find((entry) => entry.id === kind)?.icon ?? Shapes;

/** The kind of a paper for one of the app's tasks. */
export const kindOfTask = (task: string): PaperKind =>
  PAPER_KINDS.find((entry) => entry.task === task)?.id ?? "other";

export const isPaperKind = (value: string | null): value is PaperKind =>
  PAPER_KINDS.some((entry) => entry.id === value);

export function paperLanguages(paper: Pick<Paper, "input_language" | "output_language">): string {
  const input = platformLanguageName(paper.input_language);
  return !paper.output_language || paper.output_language === paper.input_language
    ? input : `${input} → ${platformLanguageName(paper.output_language)}`;
}

/** Whether this person can start a test with the paper. */
export const canTest = ({ grading }: Pick<Paper, "grading">) =>
  grading.human || grading.ai || grading.program || grading.gemba;

export const paperPath = (id: string) => `/tests/paper/${encodeURIComponent(id)}`;
export const startTestPath = (id: string) => `/evaluations/new?${new URLSearchParams({ paper: id })}`;
/** The longer form, which can also give the AIs a skill. */
export const skillTestPath = (id: string) => `/studio?${new URLSearchParams({ action: "create", source: "skill", paper: id })}`;
/** Where "Test" on a paper goes: the longer form, or the short one when only a
 * program can grade the paper: then there is nothing to choose. */
export const testPath = (paper: Pick<Paper, "id" | "grading">) => (paper.grading.human ? skillTestPath : startTestPath)(paper.id);
