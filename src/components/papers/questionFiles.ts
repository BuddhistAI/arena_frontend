// The questions of a new paper, read in the browser so a person sees them
// before saving. The server reads the same file again and has the last word
// (arena_backend service/papers.py uses the same column names).
import { splitPassages } from "../studio/passages";
import { splitDelimited } from "../studio/questionRows";
import { hasMedia, isProgramOnly } from "./kinds";
import type { PaperKind, PaperQuestion } from "../../types/papers";

export const MAX_QUESTIONS = 1000;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_CHARACTERS = 2000;

export interface PaperRow {
  question: string;
  answer?: string;
  /** The name of the page image or recording. */
  file?: string;
  /** "practice" or "test", as written in the file; missing when it says nothing. */
  set?: string;
}

const QUESTION = ["question", "input", "text"];
const ANSWER = ["answer", "correct_answer", "reference", "expected_answer"];
const MEDIA = ["file", "filename", "file_name", "media"];
const SETS = ["practice", "test"];
const column = (name: string) => name.trim().toLowerCase().replace(/ /g, "_");

function shown(value: unknown): string {
  if (value === undefined || value === null) return "";
  return typeof value === "string" ? value.trim() : JSON.stringify(value);
}

/** The first of these columns that has something in it. */
const named = (row: Record<string, unknown>, names: string[]): string =>
  shown(Object.entries(row).find(([key, value]) => names.includes(column(key)) && shown(value))?.[1]);

/** Choices in their own columns A to H, as lines under the question. */
function choices(row: Record<string, unknown>): string[] {
  return Object.entries(row)
    .filter(([key, value]) => /^[a-h]$/i.test(key.trim()) && shown(value))
    .map(([key, value]) => `${key.trim().toUpperCase()}. ${shown(value)}`)
    .sort();
}

function toRow(value: unknown, kind: PaperKind): PaperRow {
  if (typeof value === "string") return { question: value.trim() };
  const row = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const question = named(row, QUESTION);
  const answer = named(row, ANSWER);
  const file = hasMedia(kind) ? named(row, MEDIA) : "";
  const set = hasMedia(kind) ? named(row, ["set"]).toLowerCase() : "";
  return {
    question: kind === "letters" ? [question, ...choices(row)].join("\n") : question || file,
    ...(answer && { answer }),
    ...(file && { file }),
    ...(set && { set }),
  };
}

/** The rows of a file, or null when the browser cannot read it: the server then says what is wrong. */
export function readQuestionFile(text: string, filename: string, kind: PaperKind): PaperRow[] | null {
  const body = text.replace(/^\uFEFF/, "");
  const suffix = filename.toLowerCase().match(/\.[^.]*$/)?.[0] ?? "";
  try {
    if (suffix === ".csv" || suffix === ".tsv") {
      const [header, ...rest] = splitDelimited(body, suffix === ".csv" ? "," : "\t");
      if (!header) return [];
      return rest.map((cells) => toRow(Object.fromEntries(header.map((name, i) => [name.trim(), cells[i] ?? ""])), kind));
    }
    if (suffix === ".json") {
      const data: unknown = JSON.parse(body);
      return Array.isArray(data) ? data.map((row) => toRow(row, kind)) : null;
    }
    const lines = body.split(/\r?\n/).filter((line) => line.trim());
    if (suffix === ".jsonl") return lines.map((line) => toRow(JSON.parse(line), kind));
    return suffix === ".txt" ? lines.map((line) => ({ question: line.trim() })) : null;
  } catch {
    return null;
  }
}

/** The passages of text files, for cutting a text into parts: one file is one
 * passage, and a line of --- starts the next. Line breaks stay. Null when a
 * file is not UTF-8 text. */
export async function passagesFile(files: File[]): Promise<File | null> {
  try {
    const texts = await Promise.all(files.map(async (file) => new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer())));
    const rows = texts.flatMap(splitPassages).map((question) => ({ question }));
    const name = files.length === 1 ? files[0].name.replace(/\.[^.]*$/, "") : "passages";
    return new File([rows.map((row) => `${JSON.stringify(row)}\n`).join("")], `${name}.jsonl`, { type: "application/jsonl" });
  } catch {
    return null;
  }
}

/** Two JSONL files made into one: each correct answer goes to the question
 * with its id. Null when a file cannot be read or an answer fits no question. */
export function joinAnswers(questions: string, answers: string): string | null {
  const read = (text: string) => text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim())
    .map((line) => JSON.parse(line) as Record<string, unknown>);
  try {
    const key = new Map<string, unknown>();
    for (const row of read(answers)) {
      // As it stands in the file: an answer can also be a list.
      const answer = Object.entries(row).find(([name, value]) => ANSWER.includes(column(name)) && shown(value))?.[1];
      if (row.id === undefined || answer === undefined || key.has(String(row.id))) return null;
      key.set(String(row.id), answer);
    }
    const rows = read(questions).map((row) => {
      const id = String(row.id);
      if (row.id === undefined || !key.has(id)) return row;
      const answer = key.get(id);
      key.delete(id);
      return { ...row, answer };
    });
    return key.size ? null : rows.map((row) => `${JSON.stringify(row)}\n`).join("");
  } catch {
    return null;
  }
}

/** One question on each line, or two columns copied from a spreadsheet. */
export function readTyped(text: string, withKey: boolean): PaperRow[] {
  if (!withKey) return text.split(/\r?\n/).filter((line) => line.trim()).map((line) => ({ question: line.trim() }));
  const table = splitDelimited(text, "\t");
  const first = table[0]?.map(column);
  if (first && QUESTION.includes(first[0]) && (!first[1] || ANSWER.includes(first[1]))) table.shift();
  return table.map(([question = "", answer = ""]) => ({ question: question.trim(), ...(answer.trim() && { answer: answer.trim() }) }));
}

export type RowProblem =
  | { key: "tooMany"; max: number }
  | { key: "noQuestion" | "noAnswer" | "noFile" | "tooLong" | "set"; number: number }
  | { key: "copy"; number: number; first: number };

/** The first problem of the rows, as the server would name it. `withKey`: every question needs its correct answer.
 * The correct texts of recordings and page images can come later. */
export function rowProblem(rows: PaperRow[], kind: PaperKind, task: string, withKey: boolean): RowProblem | null {
  if (rows.length > MAX_QUESTIONS) return { key: "tooMany", max: MAX_QUESTIONS };
  const media = hasMedia(kind);
  const seen = new Map<string, number>();
  for (const [index, row] of rows.entries()) {
    const number = index + 1;
    if (media && !row.file) return { key: "noFile", number };
    if (!row.question) return { key: "noQuestion", number };
    if ((withKey || kind === "letters") && !row.answer) return { key: "noAnswer", number };
    if (row.set && !SETS.includes(row.set)) return { key: "set", number };
    if (task !== "segmentation" && !isProgramOnly(kind) && row.question.length > MAX_CHARACTERS) return { key: "tooLong", number };
    const same = media ? row.file : kind === "letters" ? undefined : row.question;
    if (same !== undefined) {
      const first = seen.get(same);
      if (first) return { key: "copy", number, first };
      seen.set(same, number);
    }
  }
  return null;
}

export type TextsProblem =
  | { key: "noRows" }
  | { key: "noFile" | "set"; number: number }
  | { key: "unknownFile"; number: number; file: string }
  | { key: "copy"; number: number; first: number };

/** What a table of correct texts changes in a paper of recordings or page
 * images. An empty cell changes nothing, as on the server. */
export function textChanges(rows: PaperRow[], questions: PaperQuestion[]): { problem: TextsProblem } | { added: number; changed: number; moved: number } {
  if (!rows.length) return { problem: { key: "noRows" } };
  const known = new Map(questions.map((question) => [question.file, question]));
  const seen = new Map<string, number>();
  const result = { added: 0, changed: 0, moved: 0 };
  for (const [index, { file, answer, set }] of rows.entries()) {
    const number = index + 1;
    if (!file) return { problem: { key: "noFile", number } };
    if (set && !SETS.includes(set)) return { problem: { key: "set", number } };
    const first = seen.get(file);
    if (first) return { problem: { key: "copy", number, first } };
    seen.set(file, number);
    const question = known.get(file);
    if (!question) return { problem: { key: "unknownFile", number, file } };
    const now = shown(question.answer);
    if (answer && !now) result.added += 1;
    else if (answer && answer !== now) result.changed += 1;
    if (set && set !== (question.set ?? "test")) result.moved += 1;
  }
  return result;
}

/** What the server receives for typed or pasted questions. */
export const rowsToFile = (rows: PaperRow[]) =>
  new File([`${rows.map((row) => JSON.stringify({ question: row.question, ...(row.answer && { answer: row.answer }) })).join("\n")}\n`],
    "questions.jsonl", { type: "application/jsonl" });

/** A file to start from, with made-up rows that show the columns. */
export function exampleFile(kind: PaperKind): { name: string; content: string } {
  const rows: Record<PaperKind, string[]> = {
    written: ["question,answer", "What are the Three Jewels?,\"The Buddha, the Dharma and the Sangha\""],
    translations: ["text,answer", "སངས་རྒྱས།,Buddha"],
    letters: ["question,A,B,C,answer", "How many Noble Truths are there?,Three,Four,Eight,B"],
    pages: ["file,answer,set", "page-001.jpg,The text on this page,test", "page-002.jpg,,practice"],
    recordings: ["file,answer,set", "talk-001.mp3,The words in this recording,test", "talk-002.mp3,,practice"],
    other: ["text,answer", "The text to work on,The correct answer"],
  };
  // The first character tells spreadsheet programs that the file is UTF-8.
  return { name: `example-${kind}.csv`, content: `\uFEFF${rows[kind].join("\n")}\n` };
}
