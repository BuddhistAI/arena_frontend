// Shown by Try prompt and in each side of an admin's view of a Battle.

// What one model call used, as OpenRouter accounted it.
export interface ArenaUsage {
  prompt_tokens: number;
  completion_tokens: number;
  cost_usd: string; // USD as a decimal string, e.g. "0.000109"
  served_model: string; // the model that actually answered
  provider: string;
}
