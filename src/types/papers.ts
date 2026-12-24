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
