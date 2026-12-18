import i18n from "i18next";

// The raw texts of a segmentation evaluation: one file is one passage, kept
// as written, unless lines of --- divide it into several. The API reads a
// text file line by line, so passages are sent to it as JSONL.

export interface Passage {
  text: string;
  // The file it came from; null when pasted.
  source: string | null;
}

export interface PassageFile {
  // What to upload; absent where there is an error.
  file?: File;
  // Absent for a JSONL, JSON or CSV file, which the API reads itself.
  passages?: Passage[];
  error?: string;
}

// The API's limits for one voting upload.
export const MAX_PASSAGE_CHARACTERS = 2000;
const MAX_PASSAGES = 1000;
const MAX_BYTES = 2 * 1024 * 1024;

const STRUCTURED = /\.(jsonl|json|csv)$/i;
const TEXT = /\.(txt|md)$/i;
const FRONT_MATTER = /^---[ \t]*\n(?:[\w-]+:.*\n|[ \t]+.*\n|-[ \t].*\n)+---[ \t]*(?:\n|$)/;

export const passageLength = (text: string) => Array.from(text).length;

export function splitPassages(content: string): string[] {
  return content
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(FRONT_MATTER, "")
    .split(/^[ \t]*-{3,}[ \t]*$/m)
    // Only the blank lines around a passage go; its own line breaks stay.
    .map((passage) => passage.replace(/^(?:[ \t]*\n)+/, "").trimEnd())
    .filter(Boolean);
}

const nameOf = ({ source }: Passage, index: number) =>
  source
    ? i18n.t("studioSetup.passages.nameWithSource", { number: index + 1, source })
    : i18n.t("studioSetup.passages.name", { number: index + 1 });

function problemWith(passages: Passage[]): string | undefined {
  if (!passages.length) return i18n.t("studioSetup.passages.errors.none");
  if (passages.length > MAX_PASSAGES) return i18n.t("studioSetup.passages.errors.tooMany", { max: MAX_PASSAGES });
  const long = passages.findIndex(({ text }) => passageLength(text) > MAX_PASSAGE_CHARACTERS);
  if (long !== -1)
    return i18n.t("studioSetup.passages.errors.tooLong", {
      name: nameOf(passages[long], long), length: passageLength(passages[long].text), max: MAX_PASSAGE_CHARACTERS,
    });
  const seen = new Map<string, number>();
  for (const [index, { text }] of passages.entries()) {
    const first = seen.get(text);
    if (first !== undefined)
      return i18n.t("studioSetup.passages.errors.duplicate", { name: nameOf(passages[index], index), number: first + 1 });
    seen.set(text, index);
  }
}

export function passageFile(passages: Passage[], name = "passages"): PassageFile {
  const error = problemWith(passages);
  if (error) return { passages, error };
  const file = new File(
    passages.map(({ text }) => `${JSON.stringify({ input: text })}\n`),
    `${name}.jsonl`,
    { type: "application/x-ndjson" },
  );
  if (file.size > MAX_BYTES) return { passages, error: i18n.t("studioSetup.passages.errors.tooMuchText") };
  return { file, passages };
}

export async function readPassages(files: File[]): Promise<PassageFile> {
  if (files.some(({ name }) => STRUCTURED.test(name)))
    return files.length === 1
      ? files[0].size > MAX_BYTES ? { error: i18n.t("studioSetup.files.tooLarge") } : { file: files[0] }
      : { error: i18n.t("studioSetup.passages.errors.structuredAlone") };
  const passages: Passage[] = [];
  for (const file of files) {
    if (!TEXT.test(file.name)) return { error: i18n.t("studioSetup.passages.errors.notText", { name: file.name }) };
    if (file.size > MAX_BYTES) return { error: i18n.t("studioSetup.passages.errors.fileTooLarge", { name: file.name }) };
    let content: string;
    try {
      content = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
    } catch {
      return { error: i18n.t("studioSetup.passages.errors.notUtf8", { name: file.name }) };
    }
    const found = splitPassages(content);
    if (!found.length) return { error: i18n.t("studioSetup.passages.errors.empty", { name: file.name }) };
    passages.push(...found.map((text) => ({ text, source: file.name })));
  }
  return passageFile(passages, files.length === 1 ? files[0].name.replace(TEXT, "") : undefined);
}
