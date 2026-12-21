import { describe, expect, it } from "vitest";
import { leftToGrade } from "./useMyAssignments";
import type { ArenaChallenge } from "../types/arenaChallenge";

const challenge = (id: string, extra: Partial<ArenaChallenge> = {}) =>
  ({ id, created_by: "google-oauth2|10987synthetic", question_count: 10, questions_done: 0, ...extra }) as ArenaChallenge;

describe("what is left to grade", () => {
  it("leaves out finished evaluations and the person's own", () => {
    const me = "auth0|5f1c0de0synthetic";
    const list = [
      challenge("open"),
      challenge("started", { questions_done: 3 }),
      challenge("finished", { questions_done: 10 }),
      challenge("typed", { question_count: 0 }),
      challenge("published-by-me", { created_by: me }),
      challenge("published-for-me"),
    ];
    expect(leftToGrade(list, me, new Set(["published-for-me"])).map((item) => item.id)).toEqual(["open", "started", "typed"]);
    expect(leftToGrade(list, undefined).map((item) => item.id)).toEqual(["open", "started", "typed", "published-by-me", "published-for-me"]);
  });
});
