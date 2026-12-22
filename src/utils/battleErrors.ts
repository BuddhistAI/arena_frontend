import type { TFunction } from "i18next";
import { ArenaRequestError } from "../api/arenaRequest";

// The backend's refusals of a Battle, as it words them (routers/battles.py),
// and the plain, translated sentence an evaluator sees instead. The backend
// is not changed for this: a detail it words differently, or one not listed
// here, is shown as it comes.
const FRIENDLY: Record<string, string> = {
  "Sign in to battle.": "arena.errors.signIn",
  "This Arena Challenge is Closed and accepts no new Battles.": "arena.errors.closed",
  "The AIs have not answered yet. You can grade when all answers are ready.": "papers.answers.notYet",
  "This Arena Challenge is for its Arena Evaluators only. Ask an admin to add you.": "arena.errors.notEvaluator",
  "This Arena Challenge needs at least two Arena Models in its Arena Model Pool to start a Battle.":
    "arena.errors.notEnoughModels",
  "The questions are still being translated. Try again in a minute.": "arena.errors.translating",
  "You no longer have permission to vote in this evaluation.": "arena.errors.noLongerAllowed",
  "Only the user who started this Battle can vote on it.": "arena.errors.notYours",
  "Only the user who started this Battle can skip it.": "arena.errors.notYours",
  "This Battle cannot be voted on: it is not ready, or already voted.": "arena.errors.cannotVote",
  "This Battle cannot be skipped: it is already voted, skipped or failed.": "arena.errors.cannotSkip",
};

// What to tell the user about a failed Battle request.
export const battleErrorMessage = (error: unknown, t: TFunction): string => {
  if (!(error instanceof Error)) return String(error);
  const key = error instanceof ArenaRequestError ? FRIENDLY[error.message] : undefined;
  return key ? t(key) : error.message;
};
