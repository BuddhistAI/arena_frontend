export interface Profile {
  id: string;
  name: string;
  base_model: string;
  notes: string;
}

export interface Passage {
  source: string;
  personal: string;
  raw?: string;
}

export type Choice = "a" | "b" | "tie" | "neither";
type Outcome = "personal" | "raw" | "tie" | "neither";
export interface Comparison {
  id: string;
  profile_id: string;
  name: string;
  base_model: string;
  model: string;
  prompt: string;
  manual: boolean;
  provider?: string;
  input_rate?: string;
  output_rate?: string;
  created_at: string;
  total: number;
  reviewed: number;
  scores?: Record<Outcome, number>;
  current?: { source: string; a?: string; b?: string; busy: boolean };
  results?: (Passage & {
    outcome: Outcome;
    cost?: string;
    served_model?: string;
  })[];
}

export function sources(text: string) {
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function assignment(prompt: string, inputs: string[]) {
  if (inputs.length === 1) return prompt.trim() + "\n\n" + inputs[0];
  return [
    prompt.trim(),
    'Process each passage independently. Return only a JSON array of objects with the same numeric "id" and a string "response" for each passage.',
    JSON.stringify(
      inputs.map((input, i) => ({ id: i + 1, input })),
      null,
      2,
    ),
  ].join("\n\n");
}

export function parseAnswers(
  text: string,
  count: number,
  label: string,
): string[] {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const fail = () =>
    new Error(
      `${label} needs ${count} answers. Use one per line or JSON with each ID from 1 to ${count} exactly once.`,
    );
  if (cleaned.startsWith("[")) {
    let rows: unknown;
    try {
      rows = JSON.parse(cleaned);
    } catch {
      throw fail();
    }
    if (!Array.isArray(rows) || rows.length !== count) throw fail();
    const values = new Map<number, string>();
    for (const row of rows) {
      if (
        !row ||
        !Number.isInteger(row.id) ||
        row.id < 1 ||
        row.id > count ||
        values.has(row.id) ||
        typeof row.response !== "string" ||
        !row.response.trim()
      )
        throw fail();
      values.set(row.id, row.response.trim());
    }
    return Array.from({ length: count }, (_, i) => values.get(i + 1)!);
  }
  if (count === 1 && cleaned) return [cleaned];
  const lines = cleaned.split(/\r?\n/).map((line) => line.trim());
  if (lines.length !== count || lines.some((line) => !line)) throw fail();
  return lines;
}

export function downloadText(name: string, data: string) {
  const url = URL.createObjectURL(
    new Blob([data], { type: "text/plain;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
