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
