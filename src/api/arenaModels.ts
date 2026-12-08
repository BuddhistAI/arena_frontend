import type {
  ArenaModel,
  ArenaModelUpdate,
  OpenRouterList,
} from "../types/arenaModel";
import { arenaRequest } from "./arenaRequest";

// Refusals are ArenaRequestError with the backend's explanation: 503 means
// OPENROUTER_API_KEY is not set, 502 that OpenRouter failed, 400/409 that
// the model cannot be added, 404 that the model is not in the pool.
export const arenaModelsApi = {
  // Every Arena Model in the pool (admin only).
  getPool: (): Promise<ArenaModel[]> => arenaRequest("/arena/models"),

  // OpenRouter's text models that are not :free variants, newest first,
  // fetched live, with the pool entries OpenRouter no longer lists (admin
  // only).
  getOpenRouterModels: (): Promise<OpenRouterList> =>
    arenaRequest("/arena/models/openrouter"),

  // Add a model from OpenRouter's list to the pool, enabled (admin only).
  addModel: (id: string): Promise<ArenaModel> =>
    arenaRequest("/arena/models", {
      method: "POST",
      body: JSON.stringify({ id }),
    }),

  // Change a pool entry's display name or enabled flag (admin only). Model
  // ids contain "/", which the backend route takes as part of the id.
  updateModel: (id: string, changes: ArenaModelUpdate): Promise<ArenaModel> =>
    arenaRequest(`/arena/models/${id.split("/").map(encodeURIComponent).join("/")}`, {
      method: "PATCH",
      body: JSON.stringify(changes),
    }),
};
