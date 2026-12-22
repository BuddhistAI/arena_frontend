// The sections of the Tests page and the Studio link of an exam paper
// (design: docs/designs/2026-12-21-tests-page.md).
import type { TestSet } from "./index";

export const SECTIONS = ["exam", "knowledge", "translation", "transcription", "other"] as const;
export type SectionId = (typeof SECTIONS)[number];
export const SECTION_ANCHOR: Record<SectionId, string> = {
  exam: "exam-papers", knowledge: "knowledge-questions", translation: "translation-tests",
  transcription: "transcription-tests", other: "other-tasks",
};
/** The starting criteria of an AI judge for an exam paper; the team can change them in Studio. */
const EXAM_RUBRIC =
  "You are an examiner at a Tibetan Buddhist monastic college. Prefer the answer that is correct in doctrine, answers the whole question, and explains and quotes as the tradition teaches.";

/** The section of a test set follows its task; exam sets have their own. */
export function sectionOf(set: TestSet): SectionId {
  if (set.kind === "exam-papers") return "exam";
  // The knowledge base has no task ID for speech to text yet, only its title.
  const task = set.task ?? (set.task_title === "Speech to text" ? "speech-to-text" : undefined);
  if (task === "buddhist-knowledge-qa") return "knowledge";
  if (task === "translation") return "translation";
  if (task === "ocr" || task === "speech-to-text" || task === "transcription") return "transcription";
  return "other";
}

/** The Studio address that starts an evaluation of these papers, with their
 * questions. Access stays "team": Studio opens to everyone when the key is missing. */
export function paperStudioLink(method: "human" | "ai", name: string, papers: string[]): string {
  const params = new URLSearchParams({
    action: "create", task: "question_answer", input_language: "bo", method,
    access: "team", reference_mode: "blind", name, papers: papers.join(","),
  });
  if (method === "ai") params.set("rubric", EXAM_RUBRIC);
  return `/studio?${params}`;
}
