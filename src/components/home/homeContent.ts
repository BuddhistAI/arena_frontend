import type { Evaluation } from "../../types/platform";
import { summaryOf } from "../platform/aboutTests";
import { errorUnit } from "../platform/plainScore";
import type { RankingRow } from "../platform/RankingChart";
import { byLanguage, resultLanguage, siteLanguage } from "../platform/rankings";
import { drawnRows, isOfKind, KINDS, leadOf, type Board, type Kind } from "../platform/taskRanking";

// The parts of Home that change by themselves. All of it comes from the public
// tests and their results (design: docs/designs/2026-12-22-overview-and-homepage.md).

/** The number of the day where the visitor is. What Home shows follows from it. */
export const dayNumber = (now = new Date()) => Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000;

/** The one of ``list`` whose turn it is. */
export const turn = <T>(list: T[], day: number): T | undefined => list[day % list.length];

const isPublic = (test: Evaluation) =>
  test.status === "published" && test.participant_access === "public" && test.result_visibility === "public";
const hasResult = (test: Evaluation) => test.can_view_results && Boolean(test.top_performing);

/** The kinds of work with results, each with the tests that lead it, as in Overview. */
export const kindsWithResults = (tests: Evaluation[], locale: string) =>
  KINDS.map((kind) => ({
    kind,
    tests: leadOf(tests.filter((test) => hasResult(test) && isOfKind(kind, test)), { language: siteLanguage(locale), from: "" }),
  })).filter((entry) => entry.tests.length);

/** The assistants that many people know. Submitted names are typed by people, so a name must start with it, or with its maker. */
const ASSISTANT = /^(?:[^:]{1,40}: )?(?:(?:openai|anthropic|google|xai|microsoft) )?(?:gpt[- ]?\d|(?:chatgpt|claude|gemini|grok|copilot)(?![a-z]))/i;
/** So many more right out of 100 is a clear difference. */
const CLEAR = 10;

/**
 * The best known assistant beside the best other AI, the better one first,
 * whichever that is. Null unless both are in the ranking and clearly apart.
 * Only for what is right out of 100: in comparisons, 10 wins can be chance.
 */
export function assistantAndOther(board: Board): [RankingRow, RankingRow] | null {
  const rows = drawnRows(board);
  if (board.higherIsBetter || !errorUnit(board.metric) || rows.some(({ score }) => !(score >= 0 && score <= 1))) return null;
  const assistant = rows.find(({ name }) => ASSISTANT.test(name));
  const other = rows.find(({ name }) => !ASSISTANT.test(name));
  if (!assistant || !other || Math.round(Math.abs(assistant.score - other.score) * 1000) / 10 < CLEAR) return null;
  return assistant.score < other.score ? [assistant, other] : [other, assistant];
}

export type Fact =
  | { id: "ahead"; work: string; rows: [RankingRow, RankingRow] }
  | { id: "first"; work: string; rows: RankingRow[] };

/** The facts about the kinds of work, each once: they go through the kinds of
 *  work first, then through the kinds of facts. */
export function factsOf(boards: { work: string; board: Board }[]): Fact[] {
  return [
    ...boards.flatMap(({ work, board }): Fact[] => {
      const rows = assistantAndOther(board);
      return rows ? [{ id: "ahead", work, rows }] : [];
    }),
    // One AI alone is not the best of any.
    ...boards.filter(({ board }) => board.rows.length > 1).map(({ work, board }): Fact => ({ id: "first", work, rows: drawnRows(board).slice(0, 3) })),
  ];
}

export interface News {
  test: Evaluation;
  kind: "results" | "added";
  date: string;
}

const time = (date: string) => Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/.test(date) ? date : `${date}Z`) || 0;

/** The newest tests and results, newest first; the versions of a test stand there once. */
export function newsOf(tests: Evaluation[], most = 3): News[] {
  const firstVersion = (test: Evaluation): string => {
    const parent = tests.find(({ id }) => id === test.parent_id);
    return parent ? firstVersion(parent) : test.parent_id ?? test.id;
  };
  const seen = new Set<string>();
  return tests.filter((test) => test.status === "published")
    .map((test): News => {
      const summary = summaryOf(test);
      // The date of a test that goes on is that of its last vote: no news.
      return hasResult(test) && summary?.status === "completed" && summary.evaluated_at
        ? { test, kind: "results", date: summary.evaluated_at } : { test, kind: "added", date: test.created_at };
    })
    .filter(({ date }) => date && time(date))
    .sort((a, b) => time(b.date) - time(a.date))
    .filter(({ test }) => !seen.has(firstVersion(test)) && seen.add(firstVersion(test)))
    .slice(0, most);
}

export type Need =
  | { id: "grade"; test: Evaluation }
  /** ``test``: there is a test already, without results. A team may have it for itself; its name is public. */
  | { id: "noResult"; kind: Kind; test?: Evaluation }
  | { id: "noLanguage"; kind: Kind; language: string };

/** What is missing. ``complete``: ``tests`` are all the public tests; else nobody knows what has no result. */
export function needsOf(tests: Evaluation[], locale: string, complete: boolean): Need[] {
  const waiting = tests.filter((test) => isPublic(test) && test.arena_id && test.can_participate && test.methods.includes("human")
    && test.result_summary?.method === "human" && ["not_started", "in_progress"].includes(test.result_summary.status));
  const ranked = tests.filter(hasResult);
  // Results that only a team can see are results: then nothing is said about the kind of work.
  const known = (kind: Kind) => complete && !tests.some((test) => isOfKind(kind, test) && !test.can_view_results);
  const language = siteLanguage(locale);
  const knowledge = ranked.filter((test) => isOfKind(KINDS[0], test));
  return [
    ...waiting.map((test): Need => ({ id: "grade", test })),
    ...KINDS.filter((kind) => known(kind) && !ranked.some((test) => isOfKind(kind, test)))
      .map((kind): Need => ({ id: "noResult", kind, test: tests.find((test) => test.status === "published" && isOfKind(kind, test)) })),
    // A test that does not state its language may be in this one.
    ...(known(KINDS[0]) && knowledge.length && knowledge.every(resultLanguage) && !byLanguage(knowledge, { language, from: "" }).matching.length
      ? [{ id: "noLanguage", kind: KINDS[0], language } as Need] : []),
  ];
}

/** The test for the question of the day: of Buddhist knowledge, public, and in the site's language if there is one. */
export const questionTest = (tests: Evaluation[], locale: string): Evaluation | undefined =>
  leadOf(tests.filter((test) => isPublic(test) && hasResult(test) && isOfKind(KINDS[0], test)), { language: siteLanguage(locale), from: "" })[0];

/** The questions that are plain text. */
export const plainQuestions = (items: { id: string; input: unknown }[] | undefined): string[] =>
  (items ?? []).map(({ input }) => (typeof input === "string" ? input.trim() : "")).filter(Boolean);

