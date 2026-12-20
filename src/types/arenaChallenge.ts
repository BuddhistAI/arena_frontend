// Arena Challenges of the Zero-shot Arena (backend /arena/challenges).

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
  // How many of them the signed-in user has voted on or skipped (each
  // question once); 0 for anonymous visitors.
  questions_done: number;
}


