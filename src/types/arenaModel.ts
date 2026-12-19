// Text models offered by OpenRouter and the configured inference providers.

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
