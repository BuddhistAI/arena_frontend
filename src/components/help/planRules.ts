// The proposed plan of "Get help with an evaluation": fixed rules, no AI.
// They follow what a test already allows for each task (studio/taskGuide.ts)
// and what Docs says about who can read what ("What is public and what is
// private"). Design: docs/designs/2026-12-20-first-principles-navigation.md.
import type { HelpAnswers } from "../../api/community";
import { newPaperLink } from "../../data/testSets/sections";
import { kindOfTask } from "../papers/kinds";
import { taskGuide } from "../studio/taskGuide";

export type Approach = "script" | "none" | "human_own" | "ai_reference" | "human_open";

export interface Plan {
  approach: Approach;
  /** How the plan grades the test. */
  method?: "human" | "ai" | "script";
  /** Who may take part: "team" is "People I invite". */
  access?: "team" | "public";
  /** Whether AI grading compares each answer with the correct answer. */
  referenceMode?: "reference";
  reasonKey: string;
  /** Extra notes, as translation keys, in the order they are shown. */
  notes: string[];
  firstStepKey: string;
  /** Whether "Create the paper" is offered. */
  canContinue: boolean;
}

const RECOGNITION = new Set(["ocr", "transcription"]);

export function proposePlan(answers: Pick<HelpAnswers, "task" | "has_answers" | "graders" | "material_kind">): Plan {
  const key = taskGuide(answers.task).key;
  const hasAnswers = answers.has_answers !== "no";
  let plan: Omit<Plan, "notes" | "firstStepKey">;
  if (RECOGNITION.has(key)) {
    plan = hasAnswers
      ? { approach: "script", method: "script", access: "team", reasonKey: "site.help.reason.scriptRecognition", canContinue: true }
      : { approach: "none", reasonKey: "site.help.reason.needText", canContinue: false };
  } else if (key === "text_correction" && hasAnswers) {
    plan = { approach: "script", method: "script", access: "team", reasonKey: "site.help.reason.scriptCorrection", canContinue: true };
  } else if (answers.graders === "own") {
    plan = { approach: "human_own", method: "human", access: "team", reasonKey: "site.help.reason.humanOwn", canContinue: true };
  } else if (hasAnswers) {
    plan = { approach: "ai_reference", method: "ai", access: "team", referenceMode: "reference", reasonKey: "site.help.reason.aiReference", canContinue: true };
  } else {
    plan = { approach: "human_open", method: "human", access: "public", reasonKey: "site.help.reason.humanOpen", canContinue: true };
  }
  const notes: string[] = [];
  if (answers.has_answers === "some" && (plan.approach === "script" || plan.approach === "ai_reference"))
    notes.push("site.help.note.forSome");
  if (plan.approach !== "script" && plan.approach !== "none") notes.push("site.help.note.ruleBased");
  if (answers.graders === "need_help") notes.push("site.help.note.noGraderService");
  const firstStepKey =
    answers.material_kind === "benchmark" ? "site.help.first.benchmark"
      : answers.material_kind === "none" ? "site.help.first.none"
        : plan.approach === "script" ? "site.help.first.ownScript"
          : "site.help.first.own";
  return { ...plan, notes, firstStepKey };
}

/** The address of Create a paper with what the plan knows. */
export function paperLink(answers: Pick<HelpAnswers, "task" | "input_language" | "output_language">): string {
  const kind = answers.task ? kindOfTask(answers.task) : undefined;
  return newPaperLink({
    kind, task: kind === "other" ? answers.task : undefined,
    input_language: answers.input_language, output_language: answers.output_language,
  });
}
