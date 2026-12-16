// Arena Models and each Arena Challenge's Arena Model Pool.

// An Arena Model (PATCH /arena/models/{id} answers it). Its display name is
// shared by every pool and Arena Leaderboard it is on. Never deleted.
export interface ArenaModel {
  id: string; // its Arena id, e.g. "anthropic/claude-sonnet-4.5" or "monlam/melong-2.8"
  display_name: string;
  added_by: string;
  created_at: string;
  updated_at: string;
}

// An Arena Model in one Arena Challenge's pool
// (GET /arena/challenges/{id}/models).
export interface PoolMember {
  id: string;
  display_name: string;
  added_by: string;
  added_at: string; // when it joined this pool, UTC without a zone suffix
}

// A text model OpenRouter or a configured inference provider lists that can
// join a pool or run in Try prompt (GET /arena/models/openrouter).
export interface OpenRouterModel {
  id: string;
  name: string;
  provider: string; // the inference provider that serves it: "OpenRouter", "Monlam"...
  released_at: string; // UTC, without a zone suffix
  // USD per million tokens, as a decimal string; null when the price varies
  // per request (OpenRouter's routers).
  prompt_price_per_million: string | null;
  completion_price_per_million: string | null;
  supports_tools?: boolean; // whether it can run a skill's scripts
}

export interface OpenRouterList {
  models: OpenRouterModel[];
}

// The model list read against one Arena Challenge's pool
// (GET /arena/challenges/{id}/models/openrouter).
export interface OpenRouterPoolModel extends OpenRouterModel {
  in_pool: boolean;
}

export interface OpenRouterPoolList {
  models: OpenRouterPoolModel[];
  // This pool's members no configured inference provider offers any more,
  // from the same live fetch. The backend changes nothing about them; an
  // admin decides.
  removed_by_openrouter: PoolMember[];
}
