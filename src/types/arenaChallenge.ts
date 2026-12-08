// Arena Challenges of the Zero-shot Arena (backend /arena/challenges).
// Not the template Arena's types/arena_challenge.ts.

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
}

// Try prompt (POST /arena/challenges/try-prompt): a draft Arena Prompt run
// once on one Arena Model with sample text. Nothing is stored.
export interface TryPromptRequest {
  model_id: string;
  prompt: string;
  text: string;
}

// What one model call used, as OpenRouter accounted it.
export interface ArenaUsage {
  prompt_tokens: number;
  completion_tokens: number;
  cost_usd: string; // USD as a decimal string, e.g. "0.000109"
  served_model: string; // the model that actually answered
  provider: string;
}

export interface TryPromptResult {
  output: string;
  usage: ArenaUsage;
}
