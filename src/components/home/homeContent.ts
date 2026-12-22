import type { Evaluation } from "../../types/platform";
import { summaryOf } from "../platform/aboutTests";
import { byLanguage, resultLanguage, siteLanguage } from "../platform/rankings";
import { isOfKind, KINDS, leadOf, type Kind } from "../platform/taskRanking";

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

