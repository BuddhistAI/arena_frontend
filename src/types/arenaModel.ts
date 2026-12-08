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

export interface OpenRouterList {
  models: OpenRouterModel[];
}
