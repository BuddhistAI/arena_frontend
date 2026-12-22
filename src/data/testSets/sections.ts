// What the Exam papers for AI page (/tests) says of each set, and its links
// (design: docs/designs/2026-12-22-papers-and-tests.md).
import type { TestSet } from "./index";
import type { PaperKind } from "../../types/papers";

/** "exam": questions only. Every other set was made with correct answers. */
export type SectionId = "exam" | "knowledge" | "translation" | "transcription" | "other";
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

/** What the AIs give back in a set, for its icon and word. */
export function kindOfSet(set: TestSet): PaperKind {
  const section = sectionOf(set);
  if (section === "translation") return "translations";
  if (section === "transcription") return set.task === "ocr" ? "pages" : "recordings";
  if (section === "other") return "other";
  return /^multiple choice/i.test(set.format ?? "") ? "letters" : "written";
}

/** Sets whose files a visitor can bring to this site: the license is open and
 * the set's link opens the data. The language is the site's own code; a set
 * without an entry has no button. */
const FILE_LANGUAGES: Record<string, string> = {
  "Thai Dhamma Studies exams (Nak Tham)": "th",
  "Daham Danuma": "si",
  "BDRC Tibetan OCR benchmark": "bo",
  "Tibetan OCR diagnostic benchmark": "bo",
  "Tibetan speech-to-text benchmark": "bo",
};

/** The address of Create a paper with what is known filled in. */
export const newPaperLink = (known: { kind?: PaperKind; task?: string; name?: string; input_language?: string; output_language?: string; from?: string } = {}) => {
  const params = new URLSearchParams(Object.entries(known).filter((entry): entry is [string, string] => Boolean(entry[1])));
  return `/tests/new${params.size ? `?${params}` : ""}`;
};

/** "Get the files": Create a paper, with the link to the set's page on top; or null. */
export function getFilesLink(set: TestSet): string | null {
  const language = FILE_LANGUAGES[set.name];
  if (!language || !["open", "open-nc"].includes(set.access)) return null;
  return newPaperLink({ kind: kindOfSet(set), name: set.name, input_language: language, from: set.name });
}
