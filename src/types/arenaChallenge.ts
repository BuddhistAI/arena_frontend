// Arena Challenges of the Zero-shot Arena (backend /arena/challenges).
import type { ArenaUsage } from "./arenaUsage";

// Live accepts new Battles; Closed is final and keeps its Arena Leaderboard.
export type ArenaChallengeStatus = "live" | "closed";

// What the models do with a Battle's input text: translate it, or answer it
// as a question. Fixed once created, like the prompt and the languages. It is
// also the i18next context of the Arena's wording: a key's
// `_question_answer` variant, else the key itself.
export type ArenaChallengeType = "translation" | "question_answer";

// Who may start Battles: anyone signed in ("open"), or only the Arena
// Evaluators an admin adds, and admins ("evaluators"). Can change any time.
export type ArenaChallengeAccess = "open" | "evaluators";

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
  prompt: string;
  description?: string;
  access: ArenaChallengeAccess;
  // OpenRouter ids of at least two different text models: the Arena Model
  // Pool it starts with, so Battles can start at once.
  model_ids: string[];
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
