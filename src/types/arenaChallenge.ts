// Arena Challenges of the Zero-shot Arena (backend /arena/challenges).
import type { ArenaUsage } from "./arenaUsage";

// Live accepts new Battles; Closed is final and keeps its Arena Leaderboard.
export type ArenaChallengeStatus = "live" | "closed";

// What the models do with a Battle's input text: translate it, or answer it
// as a question. Fixed once created, like the prompt and the languages. It is
// also the i18next context of the Arena's wording: a key's
// `_question_answer` variant, else the key itself.
export type ArenaChallengeType = "translation" | "question_answer";

// The i18next context of the Arena's wording: the type, except that a
// segmentation evaluation, which runs as a question-answer one, is worded as
// texts to segment rather than questions.
export type ArenaWording = ArenaChallengeType | "segmentation";

// Who may start Battles: anyone signed in ("open"), or only the Arena
// Evaluators an admin adds, and admins ("evaluators"). Can change any time.
export type ArenaChallengeAccess = "open" | "evaluators";

// Where an Arena Prompt comes from: written by the admin, or imported from a
// skill on GitHub.
export type PromptSource = "write" | "skill";

// A skill folder on GitHub pinned to one commit, as a skill preview returns
// it. Sent back as `skill` to create an Arena Challenge from it.
export interface SkillPin {
  owner: string;
  repo: string;
  // The skill's folder in the repo; "" for the repo's root.
  path: string;
  commit_sha: string;
  // The branch or tag the link named, for display only.
  ref: string | null;
}

// What importing does with one file of the skill folder: SKILL.md is the
// prompt, references are added to it, scripts are kept but not run yet, and
// anything else is skipped (`note` says why).
export type SkillFileRole = "instructions" | "reference" | "script" | "skipped";

export interface SkillFile {
  path: string;
  size: number;
  role: SkillFileRole;
  note: string | null;
}

// POST /arena/challenges/skill-preview: what creating from this skill would
// use. Nothing is stored.
export interface SkillPreview {
  pin: SkillPin;
  // The folder on GitHub at the pinned commit.
  url: string;
  // From SKILL.md's frontmatter.
  name: string | null;
  description: string | null;
  license: string | null;
  // The Arena Prompt it makes: SKILL.md, then its reference files.
  prompt: string;
  files: SkillFile[];
}

// Where an Arena Challenge's Arena Prompt was imported from.
export interface ArenaChallengeSkill {
  url: string;
  owner: string;
  repo: string;
  path: string;
  ref: string | null;
  commit_sha: string;
  name: string | null;
  license: string | null;
  files: SkillFile[];
}

export interface ArenaChallenge {
  id: string;
  name: string;
  type: ArenaChallengeType;
  // The language of the input text (the text to translate, or the question).
  source_language: string;
  // The language of the outputs (the translations, or the answers).
  target_language: string;
  // The Arena Prompt: fixed once created (ADR 0002).
  prompt: string;
  // Where the prompt was imported from; null for a prompt an admin wrote.
  skill: ArenaChallengeSkill | null;
  // One short line for its Human Eval card; null when the admin gave none.
  description: string | null;
  status: ArenaChallengeStatus;
  access: ArenaChallengeAccess;
  // Whether the signed-in user (or an anonymous visitor) may start Battles
  // here as far as its access goes. The Arena page offers only these; every
  // Arena Challenge is still listed, so its Arena Leaderboard stays public.
  can_battle: boolean;
  // Battles voted on in it, by anyone: the "N battles" on its card.
  battle_count: number;
  created_by: string;
  created_at: string;
  closed_at: string | null;
  // How many Arena Questions it has. 0: users type the input text; more:
  // the server gives each Battle one of these preset questions.
  question_count: number;
}

export interface ArenaChallengeCreateRequest {
  name: string;
  type: ArenaChallengeType;
  source_language: string;
  target_language: string;
  // One of the two: a written Arena Prompt, or a skill on GitHub to import
  // it from (the pin a skill preview returned).
  prompt?: string;
  skill?: SkillPin;
  description?: string;
  access: ArenaChallengeAccess;
  // OpenRouter ids of at least two different text models: the Arena Model
  // Pool it starts with, so Battles can start at once.
  model_ids: string[];
  configurations?: import("./contributions").HumanConfiguration[];
}

// Try prompt (POST /arena/challenges/try-prompt): a draft Arena Prompt run
// once on any OpenRouter text model with sample text. Nothing is stored.
// The longest card description the backend accepts.
export const DESCRIPTION_MAX_CHARACTERS = 300;

export interface TryPromptRequest {
  model_id: string;
  prompt: string;
  text: string;
}

export interface TryPromptResult {
  output: string;
  usage: ArenaUsage;
}
