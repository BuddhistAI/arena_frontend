// Arena Challenges of the Zero-shot Arena (backend /arena/challenges).
import type { ArenaUsage } from "./arenaUsage";

// Live accepts new Battles; Closed is final and keeps its Arena Leaderboard.
export type ArenaChallengeStatus = "live" | "closed";

export interface ArenaChallenge {
  id: string;
  name: string;
  source_language: string;
  target_language: string;
  // The Arena Prompt: fixed once created (ADR 0002).
  prompt: string;
  status: ArenaChallengeStatus;
  created_by: string;
  created_at: string;
  closed_at: string | null;
}

export interface ArenaChallengeCreateRequest {
  name: string;
  source_language: string;
  target_language: string;
  prompt: string;
  // OpenRouter ids of at least two different text models: the Arena Model
  // Pool it starts with, so Battles can start at once.
  model_ids: string[];
}

// Try prompt (POST /arena/challenges/try-prompt): a draft Arena Prompt run
// once on any OpenRouter text model with sample text. Nothing is stored.
export interface TryPromptRequest {
  model_id: string;
  prompt: string;
  text: string;
}

export interface TryPromptResult {
  output: string;
  usage: ArenaUsage;
}
