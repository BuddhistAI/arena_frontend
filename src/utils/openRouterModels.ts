import type { OpenRouterModel } from "../types/arenaModel";

// Whether a model matches the admin's search text: its name, id or provider,
// ignoring case. Blank text matches every model.
export const matchesModelSearch = (model: OpenRouterModel, search: string) => {
  const needle = search.trim().toLowerCase();
  return (
    !needle ||
    model.name.toLowerCase().includes(needle) ||
    model.id.toLowerCase().includes(needle) ||
    model.provider.toLowerCase().includes(needle)
  );
};

// OpenRouter's models are the many; any other provider stands out.
export const providerBadgeClass = (provider: string) =>
  `shrink-0 px-1.5 py-0.5 rounded text-[11px] font-medium leading-none ${
    provider === "OpenRouter"
      ? "bg-neutral-100 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-300"
      : "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/25 dark:text-indigo-200"
  }`;

// Configured providers use fixed tariffs. The server validates each adapter and key.
export const supportsAiVoting = (model: OpenRouterModel) =>
  !!model.provider &&
  [model.prompt_price_per_million, model.completion_price_per_million].every(
    price => price != null && Number.isFinite(Number(price)) && Number(price) >= 0,
  );
