// Reads questions and their reference answers in the browser, by the same
// rules as the server's parser (service/platform_evaluations.parse_cases), so
// the form can show each question next to its answer before anything is
// saved. The server still validates the file when the draft is saved.

export interface QuestionRow {
  input: string;
  reference?: string;
}

// Splits delimited text into rows of cells. Quoted cells may hold the
// delimiter, line breaks and doubled quotes, as spreadsheets write them.
export function splitDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let atCellStart = true;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        cell += c;
      }
    } else if (c === '"' && atCellStart) {
      quoted = true;
      atCellStart = false;
    } else if (c === delimiter) {
      row.push(cell);
      cell = "";
      atCellStart = true;
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      atCellStart = true;
    } else {
      cell += c;
      atCellStart = false;
    }
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((value) => value.trim()));
}

const QUESTION_HEADERS = ["input", "question", "text", "questions", "inputs"];
const ANSWER_HEADERS = ["reference", "expected_answer", "answer", "reference answer", "answers"];

// Two columns copied from a spreadsheet: the question, then its reference
// answer. A first row naming the columns is left out.
export function parsePastedPairs(text: string): QuestionRow[] {
  const table = splitDelimited(text, "\t");
  const first = table[0]?.map((value) => value.trim().toLowerCase());
  if (first && QUESTION_HEADERS.includes(first[0]) && (first[1] === undefined || ANSWER_HEADERS.includes(first[1])))
    table.shift();
  return table.map(([input = "", reference = ""]) => {
    const row: QuestionRow = { input: input.trim() };
    if (reference.trim()) row.reference = reference.trim();
    return row;
  });
}

const textOf = (value: unknown) => (typeof value === "string" ? value : undefined);

function fromRecord(record: unknown): QuestionRow | null {
  if (typeof record === "string") return { input: record };
  if (!record || typeof record !== "object" || Array.isArray(record)) return null;
  const fields = record as Record<string, unknown>;
  const input = textOf(fields.input ?? fields.text ?? fields.question) ?? "";
  const reference = textOf(fields.reference ?? fields.expected_answer);
  return reference !== undefined && reference.trim() ? { input, reference } : { input };
}

// The rows of an uploaded question file, or null when the browser cannot
// read it (the server's preview then says what is wrong).
export function parseQuestionFile(text: string, filename: string): QuestionRow[] | null {
  const body = text.replace(/^\uFEFF/, "");
  const suffix = filename.toLowerCase().match(/\.[^.]*$/)?.[0] ?? "";
  try {
    if (suffix === ".csv") {
      const [header, ...rest] = splitDelimited(body, ",");
      if (!header) return [];
      const names = header.map((name) => name.trim());
      return rest
        .map((cells) => fromRecord(Object.fromEntries(names.map((name, i) => [name, cells[i] ?? ""]))))
        .filter((row): row is QuestionRow => row !== null);
    }
    if (suffix === ".json") {
      const data: unknown = JSON.parse(body);
      if (!Array.isArray(data)) return null;
      return data.map(fromRecord).filter((row): row is QuestionRow => row !== null);
    }
    if (suffix === ".jsonl") {
      return body
        .split(/\r?\n/)
        .filter((line) => line.trim())
        .map((line) => fromRecord(JSON.parse(line)))
        .filter((row): row is QuestionRow => row !== null);
    }
    return body
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map((line) => ({ input: line }));
  } catch {
    return null;
  }
}

// What the server receives for pasted pairs: one JSON object per line.
export const rowsToJsonl = (rows: QuestionRow[]) =>
  rows.map((row) => JSON.stringify(row.reference ? { input: row.input, reference: row.reference } : { input: row.input })).join("\n") + "\n";

export const missingReferences = (rows: QuestionRow[]) =>
  rows.flatMap((row, index) => (row.reference?.trim() ? [] : [index + 1]));

// A sample file to start from, with two made-up rows for this kind of work.
export function sampleFile(format: "csv" | "jsonl", rows: QuestionRow[]): { name: string; content: string; type: string } {
  if (format === "jsonl")
    return {
      name: "questions-with-references.jsonl",
      type: "application/jsonl",
      content: rows.map((row, i) => JSON.stringify({ id: `q${i + 1}`, input: row.input, reference: row.reference })).join("\n") + "\n",
    };
  const quote = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
  return {
    name: "questions-with-references.csv",
    type: "text/csv",
    content: ["id,input,reference", ...rows.map((row, i) => `q${i + 1},${quote(row.input)},${quote(row.reference ?? "")}`)].join("\n") + "\n",
  };
}
