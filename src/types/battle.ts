// Battles of the Zero-shot Arena (backend /arena/battles).
import type { ArenaUsage } from "./arenaUsage";
import type { QuestionDetails } from "./platform";

// generating -> ready -> voted, or generating -> failed, or generating /
// ready -> skipped (the starter moved on without voting). An Open Battle is
// generating or ready.
export type BattleStatus = "generating" | "ready" | "voted" | "failed" | "skipped";

export type VoteResult = "a" | "b" | "draw" | "both_worst";

// The longest input text a Battle accepts.
export const BATTLE_INPUT_MAX_CHARACTERS = 2000;

// The longest note an evaluator may give with a Vote or a Skip.
export const BATTLE_NOTE_MAX_CHARACTERS = 2000;

// The longest comment a response note may have.
export const RESPONSE_NOTE_MAX_CHARACTERS = 2000;

// Which text of a response: the model's own, or its translation.
export type ResponseVersion = "original" | "translated";

// The evaluator's comment on some words of one response. The offsets count
// Unicode characters in the stored response, end excluded.
export interface ResponseNote {
  id: string;
  side: "a" | "b";
  version: ResponseVersion;
  start_offset: number;
  end_offset: number;
  quote: string;
  comment: string;
  // Whether the comment was changed after the Vote or the Skip.
  edited_after_battle: boolean;
  created_at: string;
  updated_at: string;
  // The comment it had at the Vote or the Skip; admins only.
  comment_before_edit?: string | null;
}

export type ResponseNoteCreate = Pick<
  ResponseNote,
  "side" | "version" | "start_offset" | "end_offset" | "comment"
>;

// Leave out input_text in an Arena Challenge with Arena Questions: the
// server picks the question.
export interface BattleStartRequest {
  arena_challenge_id: string;
  input_text?: string;
}

export interface BattleStarted {
  id: string;
  status: BattleStatus;
}

// The signed-in user's Daily Battle Limit today (GET /arena/battles/quota).
// `used` counts today's Battles (UTC) except Failed ones; `resets_at` is the
// next 00:00 UTC. Admins are `exempt` and never refused.
export interface BattleQuota {
  limit: number;
  used: number;
  remaining: number;
  resets_at: string;
  exempt: boolean;
}

// One side's Arena Model, revealed once the Battle is voted on.
export interface BattleModel {
  configuration?: { model_id: string; harness: string; skill_name: string | null; package_hash: string | null; script_calls?: number } | null;
  id: string;
  display_name: string;
}

// One call a model made to run a script of its skill: what came out, or why
// it was refused (then nothing ran).
export interface ScriptRun {
  script: string;
  input: string;
  stdout: string;
  stderr: string;
  exit_code: number | null;
  timed_out: boolean;
  truncated: boolean;
  refused: string | null;
}

// A Battle as its starter reads it: the models are null until it is voted
// on, the outputs until it is ready. An empty string is a completed outcome
// with no visible answer; it remains votable and must not look like loading.
export interface Battle {
  id: string;
  arena_challenge_id: string;
  // The Arena Question the Battle was given and its number; null where the
  // user typed the input text.
  question_id: string | null;
  question_number: number | null;
  // What voters see about that question (its text reference, topic and
  // type); null when it has none, absent from older servers. The models are
  // never given it.
  question_details?: Pick<QuestionDetails, "text_reference" | "topic" | "question_type"> | null;
  // What both models were given.
  input_text: string;
  // The question in Tibetan, where the models were given its English version
  // (input_text); null for a question in one language only.
  source_text: string | null;
  status: BattleStatus;
  output_a: string | null;
  output_b: string | null;
  // Both outputs translated back into the source text's language: pending,
  // done or failed; null without a source text or before the outputs.
  output_translation: "pending" | "done" | "failed" | null;
  output_a_translated: string | null;
  output_b_translated: string | null;
  model_a: BattleModel | null;
  model_b: BattleModel | null;
  result: VoteResult | null;
  // The evaluator's note, given with the Vote or the Skip.
  note: string | null;
  // Their notes on words they selected in the responses.
  response_notes?: ResponseNote[];
  created_at: string;
  voted_at: string | null;
}

// A Battle as an admin reads it: models, usage and error always.
export interface BattleAdminView extends Battle {
  user_id: string;
  // The starter's name: first and last name, else username, else email.
  evaluator_name: string | null;
  error_message: string | null;
  output_translation_error: string | null;
  usage_a: ArenaUsage | null;
  usage_b: ArenaUsage | null;
  // Null where the models may not run scripts.
  script_runs_a?: ScriptRun[] | null;
  script_runs_b?: ScriptRun[] | null;
}
