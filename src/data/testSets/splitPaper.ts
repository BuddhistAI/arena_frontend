// Finds the questions in the text of a typed exam paper (rules: "Line rules"
// in docs/designs/2026-12-22-exam-paper-questions.md). Nothing is dropped
// silently: a line that is in no question is returned in `left`.

export interface SplitQuestion {
  text: string;
  section: string;
}

export interface SplitPaper {
  questions: SplitQuestion[];
  left: string[];
  /** The numbers as the paper gives them; empty when no line has one. */
  numbers: number[];
}

/** The longest line that can be a section title. */
export const TITLE_LENGTH = 40;

// ༡༽ · ༼༡༽ · 1) · (1) · 1. · ༡། — a mark must follow, and at most three
// digits, so the year ༢༠༢༣ in a header is no question number.
const NUMBERED = /^[\s\u00a0]*[༼(（]?\s*(?:([༠-༩]{1,3})\s*[༽)）.．།]|([0-9]{1,3})\s*[༽)）.．、](?![0-9]))\s*/;

const valueOf = (digits: string) =>
  Number(digits.replace(/[༠-༩]/g, (digit) => String(digit.charCodeAt(0) - 0x0f20)));

export function splitPaper(source: string): SplitPaper {
  const lines = source.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/).map((line) => line.replace(/\u00a0/g, " ").trim());
  const filled = lines.filter(Boolean);
  if (!lines.some((line) => NUMBERED.test(line)))
    return { questions: filled.map((text) => ({ text, section: "" })), left: [], numbers: [] };

  const result: SplitPaper = { questions: [], left: [], numbers: [] };
  let section = "";
  let open = false; // whether the line above belongs to a question
  lines.forEach((line, index) => {
    if (!line) {
      // A number alone on its line: its question is still to come.
      if (result.questions[result.questions.length - 1]?.text) open = false;
      return;
    }
    const found = line.match(NUMBERED);
    if (found) {
      result.numbers.push(valueOf(found[1] ?? found[2]));
      result.questions.push({ text: line.slice(found[0].length), section });
      open = true;
      return;
    }
    if (open) {
      const question = result.questions[result.questions.length - 1];
      question.text = question.text ? `${question.text}\n${line}` : line;
      return;
    }
    const next = lines.slice(index + 1).find(Boolean);
    // Before the first question a short line is as likely a header, but a
    // section title there matters as much, and the person sees either.
    if (line.length <= TITLE_LENGTH && next && NUMBERED.test(next)) section = line;
    else result.left.push(line);
  });
  return result;
}

/** Whether the paper's own numbers run 1, 2, 3 … without a gap or a repeat. */
export const inOrder = (numbers: number[]) => numbers.every((number, index) => number === index + 1);
