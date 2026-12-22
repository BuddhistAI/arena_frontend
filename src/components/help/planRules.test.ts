import { describe, expect, it } from "vitest";
import { paperLink, proposePlan } from "./planRules";

const base = { task: "translation", has_answers: "yes", graders: "unsure", material_kind: "own" } as const;

describe("proposed plan", () => {
  it("uses rule-based grading for scanned pages and recordings with correct text", () => {
    const plan = proposePlan({ ...base, task: "ocr" });
    expect(plan).toMatchObject({ approach: "script", method: "script", access: "team", canContinue: true, firstStepKey: "site.help.first.ownScript" });
    expect(plan.notes).not.toContain("site.help.note.ruleBased");
  });

  it("asks for correct text first when recordings have none, and offers no paper", () => {
    expect(proposePlan({ ...base, task: "transcription", has_answers: "no" })).toMatchObject({ approach: "none", canContinue: false });
  });

  it("uses the person's own graders, invited only, when they have them", () => {
    expect(proposePlan({ ...base, graders: "own" })).toMatchObject({ approach: "human_own", method: "human", access: "team" });
  });

  it("uses AI grading with the correct answers, for the invited team only, without own graders", () => {
    const plan = proposePlan({ ...base, has_answers: "some", graders: "need_help" });
    expect(plan).toMatchObject({ approach: "ai_reference", method: "ai", access: "team", referenceMode: "reference" });
    expect(plan.notes).toEqual(["site.help.note.forSome", "site.help.note.ruleBased", "site.help.note.noGraderService"]);
  });

  it("starts with grading by everyone when there are neither correct answers nor graders", () => {
    expect(proposePlan({ ...base, has_answers: "no" })).toMatchObject({ approach: "human_open", method: "human", access: "public" });
  });

  it("treats the old name qa as Buddhist Knowledge, and picks the first step from the material", () => {
    expect(proposePlan({ ...base, task: "qa", material_kind: "benchmark" }).firstStepKey).toBe("site.help.first.benchmark");
    expect(proposePlan({ ...base, material_kind: "none" }).firstStepKey).toBe("site.help.first.none");
  });

  it("opens Create a paper with the kind of answer and the languages only", () => {
    const languages = { input_language: "bo", output_language: "en" };
    const read = (task: string) => {
      const link = new URL(paperLink({ task, ...languages }), "https://example.org");
      expect(link.pathname).toBe("/tests/new");
      return Object.fromEntries(link.searchParams);
    };
    expect(read("translation")).toEqual({ kind: "translations", ...languages });
    expect(read("ocr")).toEqual({ kind: "pages", ...languages });
    // Work without a kind of its own keeps its task.
    expect(read("summarization")).toEqual({ kind: "other", task: "summarization", ...languages });
  });
});
