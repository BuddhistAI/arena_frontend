// What a new test starts with, so a person can save it without writing
// anything (design: docs/designs/2026-12-22-papers-and-tests.md, 4). The
// instructions and the judge's criteria are in English: the AIs read them.
import { platformLanguageName } from "../platform/platformUtils";
import type { OpenRouterModel } from "../../types/arenaModel";
import type { AiRunEstimate } from "../../types/contributions";
import type { Paper } from "../../types/papers";

export const FIRST_AIS = 4;
export const MAX_ANSWERS = 2000;
export const MAX_PAIRS = 10000;
/** What this site pays for one test; the server has the last word. */
export const SITE_LIMIT_USD = 5;
export const OWN_LIMIT_USD = 10;
const ANSWER_TOKENS = 500;
const VERDICT_TOKENS = 150;
/** A cautious average: Tibetan needs many more tokens for each character than English. */
const CHARACTERS_PER_TOKEN = 2;
const AVERAGE_QUESTION = 300;

/** Chrome has no names for these, and gives back the code. */
const ENGLISH_NAMES: Record<string, string> = { bo: "Tibetan", dz: "Dzongkha", pi: "Pali" };
const english = (code: string) => {
  if (ENGLISH_NAMES[code]) return ENGLISH_NAMES[code];
  try { return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? platformLanguageName(code); } catch { return platformLanguageName(code); }
};

/** What the longer form's cost estimate needs to know of a paper's questions. */
export const paperPreview = ({ question_count }: Pick<Paper, "question_count">) =>
  ({ count: question_count, references: 0, input_chars: question_count * AVERAGE_QUESTION, reference_chars: 0 });

type PaperBasics = Pick<Paper, "task" | "input_language" | "output_language">;

export function defaultPrompt({ task, input_language, output_language }: PaperBasics): string {
  const from = english(input_language);
  const to = english(output_language || input_language);
  switch (task) {
    case "question_answer": return `Answer the question in ${to}. Give only the answer.`;
    case "translation": return `Translate the text from ${from} to ${to}. Give only the translation.`;
    case "text_correction": return `Correct the spelling and copying mistakes in this ${from} text. Change nothing else. Give only the corrected text.`;
    case "segmentation": return `Find the parts of this ${from} text and list them in order.`;
    case "summarization": return `Summarize the text in ${to}.`;
    default: return `Do the task in the text. Write in ${to}. Give only the result.`;
  }
}

export function defaultCriteria({ task, output_language, input_language }: PaperBasics): string {
  const to = english(output_language || input_language);
  switch (task) {
    case "question_answer": return "A good answer is correct in doctrine, answers the whole question, and explains it as the tradition teaches it.";
    case "translation": return `A good translation keeps the whole meaning of the text, uses the usual Buddhist terms, and reads well in ${to}.`;
    case "text_correction": return "A good answer corrects every mistake and changes nothing that was right.";
    case "segmentation": return "A good answer finds every part of the text, with the right start and title.";
    case "summarization": return "A good summary holds the main points of the text, adds nothing, and is short.";
    default: return "A good answer does the whole task, is correct, and adds nothing that was not asked.";
  }
}

const known = (price: string | null | undefined) => price != null && price.trim() !== "" && Number.isFinite(Number(price)) && Number(price) >= 0;

export interface TestCost {
  answers: number;
  answersUsd: number;
  judgeUsd: number;
  /** AIs without a price, by id. */
  unpriced: string[];
}

/** About what a test costs: every AI answers every question once, and the
 *  judge compares every pair. People's grades cost nothing. */
export function testCost({ models, chosen, judge, questions, instructions, criteria }: {
  models: OpenRouterModel[]; chosen: string[]; judge: string | null; questions: number; instructions: string; criteria: string;
}): TestCost {
  const catalogue = new Map(models.map((model) => [model.id, model]));
  const cost = (id: string, prompt: number, completion: number) => {
    const model = catalogue.get(id);
    if (!known(model?.prompt_price_per_million) || !known(model?.completion_price_per_million)) return NaN;
    return (Number(model?.prompt_price_per_million) * prompt + Number(model?.completion_price_per_million) * completion) / 1_000_000;
  };
  const asked = (AVERAGE_QUESTION + instructions.length) / CHARACTERS_PER_TOKEN;
  const each = chosen.map((id) => [id, questions * cost(id, asked, ANSWER_TOKENS)] as const);
  const pairs = Math.min(MAX_PAIRS, questions * chosen.length * (chosen.length - 1) / 2);
  const judging = judge ? pairs * cost(judge, asked + criteria.length / CHARACTERS_PER_TOKEN + 2 * ANSWER_TOKENS, VERDICT_TOKENS) : 0;
  return {
    answers: questions * chosen.length,
    answersUsd: each.reduce((sum, [, usd]) => sum + (Number.isNaN(usd) ? 0 : usd), 0),
    judgeUsd: Number.isNaN(judging) ? 0 : judging,
    unpriced: [...each.filter(([, usd]) => Number.isNaN(usd)).map(([id]) => id), ...(judge && Number.isNaN(judging) ? [judge] : [])],
  };
}

/** A judge reads two answers of about this many tokens, and writes a short verdict. */
const TWO_ANSWERS_TOKENS = 2 * 1000;
const JUDGE_TOKENS = 600;

/** The most a run may spend. The server's estimate takes every answer to be as
 *  long as it can ever be, up to 100 times a usual one. A run that asks for so
 *  much takes the whole day's limit, so the answers here have a usual length,
 *  with room to spare. The questions and the criteria count in full. */
export function runBudget(estimate: AiRunEstimate, judges: string[], limit: number): number {
  const answers = Number(estimate.estimated_candidate_cost_usd);
  const ceiling = Number(estimate.estimated_judge_cost_usd);
  const longest = estimate.generation_settings?.answer_max_characters;
  const verdict = estimate.generation_settings?.judges?.max_tokens;
  const prices = judges.map((judge) => estimate.prices?.[judge]);
  let judging = ceiling;
  if (longest && verdict && prices.every(Boolean)) {
    const each = (input: number, output: number) => estimate.total_pairs *
      prices.reduce((sum, price) => sum + input * Number(price?.input) + output * Number(price?.output), 0);
    // The server counts six bytes for each character of an answer.
    judging = Math.max(0, ceiling - each(2 * 6 * longest, verdict)) + each(TWO_ANSWERS_TOKENS, JUDGE_TOKENS);
  }
  return Math.min(limit, Math.max(0.01, Math.ceil(Math.min(answers + judging, answers + ceiling) * 100) / 100));
}
