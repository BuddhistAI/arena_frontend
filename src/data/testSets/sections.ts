// The sections of the Exam papers for AI page (/tests) and the Studio links of its papers
// (designs: docs/designs/2026-12-21-tests-page.md, docs/designs/2026-12-22-three-steps.md).
import type { TestSet } from "./index";
import type { EvaluationMethod } from "../../types/contributions";

/** "exam" is the section Question papers; the others are the parts of With answer key. */
export const KEY_SECTIONS = ["knowledge", "translation", "transcription", "other"] as const;
export type SectionId = "exam" | (typeof KEY_SECTIONS)[number];
export const WITH_KEY_ANCHOR = "with-answer-key";
export const SECTION_ANCHOR: Record<SectionId, string> = {
  exam: "exam-papers", knowledge: "knowledge-questions", translation: "translation-tests",
  transcription: "transcription-tests", other: "other-tasks",
};
/** The starting criteria of an AI judge for an exam paper; the team can change them in Studio. */
const EXAM_RUBRIC =
  "You are an examiner at a Tibetan Buddhist monastic college. Prefer the answer that is correct in doctrine, answers the whole question, and explains and quotes as the tradition teaches.";

/** The section of a set. An exam collection of a Tibetan lineage has no checked
 * answer key yet, so it is a question paper. Every other set was made with
 * correct answers and follows its task. */
export function sectionOf(set: TestSet): SectionId {
  if (set.kind === "exam-papers" && set.traditions.includes("Tibetan")) return "exam";
  // The knowledge base has no task ID for speech to text yet, only its title.
  const task = set.task ?? (set.task_title === "Speech to text" ? "speech-to-text" : undefined);
  if (task === "buddhist-knowledge-qa") return "knowledge";
  if (task === "translation") return "translation";
  if (task === "ocr" || task === "speech-to-text" || task === "transcription") return "transcription";
  return "other";
}

/** The Studio address that starts an evaluation of one paper. Access stays
 * "team": Studio opens to everyone when the key is missing. */
export function paperStudioLink(method: "human" | "ai", name: string): string {
  const params = new URLSearchParams({
    action: "create", task: "question_answer", input_language: "bo", method,
    access: "team", reference_mode: "blind", name,
  });
  if (method === "ai") params.set("rubric", EXAM_RUBRIC);
  return `/studio?${params}`;
}

/** Sets a visitor can start a test with: the license is open and the card's
 * link opens the data. Studio's own codes for the task and the languages; a
 * set without an entry has no link. */
export const STUDIO_SETS: Record<string, { task: string; input: string; output: string; method: EvaluationMethod }> = {
  "Thai Dhamma Studies exams (Nak Tham)": { task: "question_answer", input: "th", output: "same", method: "script" },
  "Daham Danuma": { task: "question_answer", input: "si", output: "same", method: "script" },
  "BDRC Tibetan OCR benchmark": { task: "ocr", input: "bo", output: "same", method: "script" },
  "Tibetan OCR diagnostic benchmark": { task: "ocr", input: "bo", output: "same", method: "script" },
  "Tibetan speech-to-text benchmark": { task: "transcription", input: "bo", output: "same", method: "script" },
};

/** The Studio address that starts a test with a set, or null. */
export function setStudioLink(set: TestSet): string | null {
  const entry = STUDIO_SETS[set.name];
  if (!entry || !["open", "open-nc"].includes(set.access)) return null;
  return `/studio?${new URLSearchParams({
    action: "create", task: entry.task, input_language: entry.input, output_language: entry.output,
    method: entry.method, access: "team", name: set.name,
  })}`;
}

/** The Studio address for a new exam paper of one's own. Access is "team", so
 * nothing is open to everyone by accident. */
export function newPaperLink(method: EvaluationMethod, task: string): string {
  const params = new URLSearchParams({ action: "create", task, method, access: "team" });
  if (method === "ai") params.set("reference_mode", "reference");
  return `/studio?${params}`;
}
