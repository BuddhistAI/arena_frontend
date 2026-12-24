import type { EvaluationMethod } from "./contributions";

/** What the AIs give back. It decides who can grade. */
export type PaperKind = "written" | "translations" | "letters" | "pages" | "recordings" | "other";
export type PaperAccess = "private" | "public";

/** Who can grade a test that this person makes from the paper. */
export interface PaperGrading {
  human: boolean;
  ai: boolean;
  program: boolean;
  /** An AI judge that scores each sent translation against the answer key. */
  gemba: boolean;
  /** Whether the AI judge may be given the correct answers. */
  key_for_judge: boolean;
}

export interface Paper {
  /** The exam paper with the open questions, for multiple choice made from it. */
  made_from?: string | null;
  id: string;
  name: string;
  description: string;
  kind: PaperKind;
  task: string;
  input_language: string;
  output_language: string;
  access: PaperAccess;
  maker: string | null;
  license: string | null;
  version: number;
  question_count: number;
  /** For recordings and page images: every test example has its correct text. */
  has_key: boolean;
  /** The examples that count and have their correct answer; those for practice do not count. */
  answered_count: number;
  practice_count: number;
  /** Files that nobody can understand: they count for nothing. */
  unclear_count?: number;
  owned: boolean;
  can_manage: boolean;
  publisher: string | null;
  created_at: string;
  updated_at: string;
  grading: PaperGrading;
}

export interface PaperQuestion {
  id: string;
  input: string;
  /** Only for the paper's owner and the administrators. */
  answer?: unknown;
  /** The page image or recording, and what it is for. */
  file?: string;
  set?: "practice" | "test";
  unclear?: boolean;
}

export interface PaperTest {
  id: string;
  name: string;
  status: string;
  methods: EvaluationMethod[];
  paper_version: number | null;
  can_participate: boolean;
}

export interface PaperVersion {
  version: number;
  question_count: number;
  has_key: boolean;
  answered_count: number;
  practice_count: number;
  unclear_count?: number;
  /** What changed, in the owner's words. */
  note: string;
  created_at: string;
}

export interface PaperDetail extends Paper {
  questions: PaperQuestion[];
  tests: PaperTest[];
  /** Newest first; empty for other people, and until the questions are replaced once. */
  versions?: PaperVersion[];
  /** Only for the owner. */
  writing_rules?: string;
}

export interface PaperSetup {
  name: string;
  description?: string;
  kind: PaperKind;
  task?: string;
  input_language: string;
  output_language: string;
  access: PaperAccess;
  maker?: string;
  license?: string;
  rights_confirmed: boolean;
}

export type PaperChanges = Partial<Pick<PaperSetup, "name" | "description" | "access" | "maker" | "license" | "rights_confirmed">> & { writing_rules?: string };

/** The files that AIs write drafts for: those for practice, or all. */
export type DraftFiles = "practice" | "all";

export interface DraftOptions {
  /** Who pays; null when the person has to add an own key first. */
  payer: "personal" | "platform" | null;
  max_models: number;
  files: Record<DraftFiles, number>;
  /** Those to try first come first. */
  models: { id: string; name: string; first: boolean; most_usd: Record<DraftFiles, number> }[];
}

export interface DraftStart {
  request_id: string;
  model_ids?: string[];
  files?: DraftFiles;
  /** Try the failed and unwritten ones again, in place of naming AIs. */
  again?: boolean;
  /** The highest cost the person saw. */
  max_usd: number;
}

export interface PaperDrafts {
  run: {
    status: "queued" | "running" | "completed" | "failed" | "cancelled" | "budget_exhausted";
    stopping: boolean;
    spent_usd: number;
    budget_usd: number;
    /** False when some calls ended without saying what they cost. */
    cost_complete: boolean;
  } | null;
  total: number;
  ready: number;
  failed: number;
  /** How many can be tried again, and the most that costs. */
  again: number;
  again_usd: number;
  files: {
    file: string;
    /** The question, for a paper without files; "file" is then its id. */
    question?: string | null;
    set: "practice" | "test";
    drafts: { label: string; status: "waiting" | "running" | "done" | "failed"; text: string | null; problem: string | null }[];
  }[];
}

/** "started" is saved but not finished; "unclear" cannot be understood. */
export type TextStatus = "open" | "started" | "done" | "unclear";
/** What came of the second person's check. */
export type TextCheckStatus = "agreed" | "differs" | "settled";

export interface PaperTexts {
  role: "owner" | "checker";
  name: string;
  kind: PaperKind;
  language: string;
  rules: string;
  /** Practice first. A person who checks gets only finished texts of others. */
  files: { file: string; set: "practice" | "test"; status: TextStatus; check: TextCheckStatus | null; saved: boolean }[];
  /** Finished texts that the paper does not have yet; for the owner. */
  to_publish?: number;
  checkers?: { user_id: string; username: string }[];
}

export interface PaperTextItem {
  file: string;
  set: "practice" | "test";
  status: TextStatus;
  text: string;
  revision: number;
  /** The letter of the draft it began with. */
  draft: string | null;
  drafts: { label: string; text: string }[];
  /** A null text means "cannot be understood". */
  check: { status: TextCheckStatus; text: string | null; by?: string | null } | null;
}

export interface TextSave {
  file: string;
  text: string;
  status: Exclude<TextStatus, "open">;
  draft: string | null;
  revision: number;
}

export interface PaperRanking {
  /** Files to finish before there is a ranking. */
  left: number;
  /** The files that every compared AI wrote. */
  files: number;
  ais: { name: string; errors: number; equal_to_first: boolean; mistakes: { wrote: string; correct: string; count: number }[] }[];
  not_compared: string[];
}

export const VERDICTS = ["correct", "partly", "wrong"] as const;
export type Verdict = (typeof VERDICTS)[number];

/** Selected words of an answer, in Unicode characters, and what is wrong. */
export interface AnswerMark {
  start: number;
  end: number;
  quote: string;
  note: string;
}

/** It counts once it has a score and a verdict. */
export interface AnswerGrade {
  score: number | null;
  verdict: Verdict | null;
  note: string;
  marks: AnswerMark[];
  revision: number;
}

export interface PaperGrades {
  role: "owner" | "expert";
  name: string;
  kind: PaperKind;
  language: string;
  questions: {
    id: string;
    input: string;
    answers: number;
    /** This person's own progress. */
    status: "open" | "started" | "done";
    /** For the owner: how many people graded all answers, and whether two verdicts differ. */
    graded_by?: number;
    differ?: boolean;
  }[];
  experts?: { user_id: string; username: string }[];
}

export interface GradeItem {
  id: string;
  input: string;
  answers: { id: string; label: string; text: string; grade: AnswerGrade | null }[];
}

export interface GradeSave extends Omit<AnswerGrade, "marks"> {
  answer: string;
  marks: Omit<AnswerMark, "quote">[];
}

export interface GradesSave {
  question: string;
  grades: GradeSave[];
}

/** One person's grade of one answer, for the owner. */
export interface GradeNote {
  question: string;
  input: string;
  answer: string;
  text: string;
  person: string | null;
  score: number;
  verdict: Verdict;
  note: string;
  marks: AnswerMark[];
}

export interface GradeResults {
  /** Questions to grade before there is a result. */
  left: number;
  questions: number;
  ais: { name: string; score: number; verdicts: Record<Verdict, number>; equal_to_first: boolean }[];
  not_compared: string[];
  graded_by: "people" | "ai";
}

/** AIs at work for a paper: how far, and what it cost. */
export interface TaskRun {
  status: "queued" | "running" | "completed" | "failed" | "cancelled" | "budget_exhausted";
  stopping: boolean;
  total: number;
  done: number;
  failed: number;
  spent_usd: number;
  budget_usd: number;
  cost_complete: boolean;
}

export interface TaskOptions {
  /** Who pays; null when the person has to add an own key first. */
  payer: "personal" | "platform" | null;
  /** How many pieces of work there are. */
  count: number;
  models: { id: string; name: string; first: boolean; most_usd: number }[];
}

/** What a person or an AI needs to grade other answers to the question. */
export interface AnswerGuide {
  must: string[];
  wrong: string[];
  sources: string[];
}

export interface PaperKey {
  role: "owner" | "expert";
  name: string;
  kind: PaperKind;
  language: string;
  questions: { id: string; input: string; answers: number; in_paper: boolean; status: "open" | "proposed" | "confirmed" }[];
  /** For the owner: graded questions without an answer, and confirmed answers the paper does not have yet. */
  to_make?: number;
  to_publish?: number;
  run?: TaskRun | null;
}

export interface KeyAnswer {
  id: string;
  tradition: string;
  text: string;
  guide: AnswerGuide;
  began_with: string | null;
  /** What an AI changed, each with the expert's note that caused it. */
  changes: { before: string; after: string; note: string | null }[];
  status: "proposed" | "confirmed";
  confirmed_by: string | null;
  confirmed_at: string | null;
  revision: number;
}

export interface KeyItem {
  id: string;
  input: string;
  paper_answer: string | null;
  answers: KeyAnswer[];
  notes: { answer: string; words: string | null; note: string }[];
}

export interface KeyConfirm {
  question: string;
  id?: string;
  revision?: number;
  tradition: string;
  text: string;
  guide: AnswerGuide;
}

/** What the AIs do for the multiple-choice questions. */
export type ChoicesPurpose = "choices" | "giveaway" | "rewrite";

export interface PaperChoices {
  role: "owner" | "expert";
  name: string;
  kind: PaperKind;
  language: string;
  /** The open questions that have multiple-choice questions. */
  questions: { id: string; input: string; choices: number; status: "proposed" | "confirmed" }[];
  /** For the owner. */
  total?: number;
  confirmed?: number;
  to_make?: number;
  /** Open questions that every AI answered well, and those without a confirmed answer. */
  stay_open?: number;
  no_key?: number;
  /** Not yet checked whether the choices give the answer away, and those that do. */
  to_check?: number;
  given_away?: number;
  /** Confirmed and not given away. */
  ready?: number;
  /** The exam paper made from them. */
  paper?: string | null;
  to_publish?: boolean;
  run?: (TaskRun & { purpose: ChoicesPurpose }) | null;
}

export interface ChoiceQuestion {
  id: string;
  point: string;
  text: string;
  /** In the order people see them. `said` are the AI's own words in answer `answer`. */
  choices: { id: string; text: string; correct: boolean; said: string | null; answer: string | null }[];
  giveaway: { asked: number; right: number; gives_away: boolean } | null;
  status: "proposed" | "confirmed";
  confirmed_by: string | null;
  confirmed_at: string | null;
  revision: number;
}

export interface ChoicesItem {
  id: string;
  input: string;
  accepted: { tradition: string; text: string }[];
  questions: ChoiceQuestion[];
}

export interface ChoicesConfirm {
  id: string;
  revision: number;
  text: string;
  point: string;
  choices: { id: string; text: string }[];
}

export type JudgePurpose = "trial" | "judge";

/** The AI judge that grades single answers, for the owner. */
export interface PaperJudge {
  /** How many more answers people must grade before a trial. */
  to_grade_first: number;
  /** Whether the paper has help for grading, and correct answers. */
  has_help: boolean;
  has_key: boolean;
  run: (TaskRun & { purpose: JudgePurpose }) | null;
  judge: {
    model_id: string;
    name: string;
    with_key: boolean;
    /** The exam paper changed since the trial. */
    stale: boolean;
    can_use: boolean;
    used: boolean;
    used_at: string | null;
    agreement: {
      answers: number;
      same: number;
      milder: number;
      stricter: number;
      /** The judge says correct, people say wrong. */
      false_correct: number;
      people_differ: number;
      score_difference: number | null;
      differences: { question: string; input: string; answer: string; text: string; people: Verdict; people_score: number; judge: Verdict; judge_score: number; reason: string }[];
    };
    between_people: { pairs: number; same: number };
    trial_left: number;
    left: number;
    /** The judge also answered the questions itself. */
    own_answers: boolean;
    results: Omit<GradeResults, "left"> | null;
  } | null;
}
