// An Arena Model in the Arena Model Pool (GET /arena/models).
export interface ArenaModel {
  id: string; // OpenRouter's model id, e.g. "anthropic/claude-sonnet-4.5"
  display_name: string;
  enabled: boolean;
  added_by: string;
  created_at: string;
  updated_at: string;
}

// A model OpenRouter lists that an admin can add (GET /arena/models/openrouter).
export interface OpenRouterModel {
  id: string;
  name: string;
  released_at: string; // UTC, without a zone suffix
  // USD per million tokens, as a decimal string; null when the price varies
  // per request (OpenRouter's routers).
  prompt_price_per_million: string | null;
  completion_price_per_million: string | null;
  in_pool: boolean;
}

// What an admin can change about an Arena Model (PATCH /arena/models/{id}).
// Arena Models are never deleted: disabling takes one out of new Battles.
export interface ArenaModelUpdate {
  display_name?: string;
  enabled?: boolean;
}

export interface OpenRouterList {
  models: OpenRouterModel[];
  // Pool entries OpenRouter no longer lists, from the same live fetch. The
  // backend changes nothing about them; an admin decides.
  removed_by_openrouter: ArenaModel[];
}
