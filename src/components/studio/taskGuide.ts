import type { EvaluationMethod } from "../../types/contributions";
import { isSegmentation } from "../platform/platformUtils";

/** The tasks the create form knows how to guide; any other task is "other". */
export type GuideKey =
  | "question_answer"
  | "translation"
  | "ocr"
  | "transcription"
  | "text_correction"
  | "summarization"
  | "search"
  | "segmentation"
  | "other";

export interface TaskGuide {
  key: GuideKey;
  /** Whether the task has an output language of its own. A task that keeps
   * the input's language (OCR, correction, segmentation, search) asks once. */
  outputLanguage: boolean;
  /** The judging method the form starts on for this task. */
  recommended: EvaluationMethod;
  /** Methods the app cannot run for this task yet: voters cannot see images
   * or hear audio, and summaries and search results have no scorer. */
  unavailable: EvaluationMethod[];
  /** Which source fields lead: a school's curriculum, or a text's origin. */
  source: "curriculum" | "text";
}

const GUIDES: Record<GuideKey, Omit<TaskGuide, "key">> = {
  question_answer: { outputLanguage: true, recommended: "human", unavailable: [], source: "curriculum" },
  translation: { outputLanguage: true, recommended: "human", unavailable: [], source: "text" },
  ocr: { outputLanguage: false, recommended: "script", unavailable: ["human", "ai"], source: "text" },
  transcription: { outputLanguage: true, recommended: "script", unavailable: ["human", "ai"], source: "text" },
  text_correction: { outputLanguage: false, recommended: "script", unavailable: [], source: "text" },
  summarization: { outputLanguage: true, recommended: "human", unavailable: ["script"], source: "text" },
  search: { outputLanguage: false, recommended: "human", unavailable: ["script"], source: "text" },
  segmentation: { outputLanguage: false, recommended: "human", unavailable: [], source: "text" },
  other: { outputLanguage: true, recommended: "human", unavailable: [], source: "text" },
};

const ALIASES: Record<string, GuideKey> = { qa: "question_answer", research: "question_answer" };

export function taskGuide(task: string): TaskGuide {
  const key: GuideKey = task in GUIDES ? (task as GuideKey)
    : ALIASES[task] ?? (isSegmentation(task) ? "segmentation" : "other");
  return { key, ...GUIDES[key] };
}
