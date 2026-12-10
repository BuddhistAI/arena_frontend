import type {
  ArenaModel,
  OpenRouterList,
  OpenRouterPoolList,
  PoolMember,
} from "../types/arenaModel";
import { arenaRequest } from "./arenaRequest";

// Model ids contain "/", which the backend routes take as part of the id.
const modelPath = (id: string) => id.split("/").map(encodeURIComponent).join("/");
const poolPath = (arenaChallengeId: string) => `/arena/challenges/${arenaChallengeId}/models`;

// Every call is admin only. Refusals are ArenaRequestError with the
// backend's explanation: 503 means no inference provider is configured, 502
// that one failed, 400 that no inference provider offers the model, 409 that
// it is in the pool already or the Arena Challenge is Closed, 404 that the
// Arena Challenge is unknown or the model not in its pool.
export const arenaModelsApi = {
  // OpenRouter's text models that are not :free variants and the configured
  // providers' models, newest first, fetched live: for Try prompt and a new Arena Challenge's starting pool.
  getOpenRouterModels: (): Promise<OpenRouterList> =>
    arenaRequest("/arena/models/openrouter"),

  // One Arena Challenge's pool, by display name.
  getPool: (arenaChallengeId: string): Promise<PoolMember[]> =>
    arenaRequest(poolPath(arenaChallengeId)),

  // The same list, each model marked in this pool or not, with this pool's
  // members no configured inference provider offers any more.
  getPoolOpenRouterModels: (arenaChallengeId: string): Promise<OpenRouterPoolList> =>
    arenaRequest(`${poolPath(arenaChallengeId)}/openrouter`),

  addModel: (arenaChallengeId: string, id: string): Promise<PoolMember> =>
    arenaRequest(poolPath(arenaChallengeId), {
      method: "POST",
      body: JSON.stringify({ id }),
    }),

  // Out of this pool only; its Rating stays on this Arena Leaderboard.
  removeModel: (arenaChallengeId: string, id: string): Promise<void> =>
    arenaRequest(`${poolPath(arenaChallengeId)}/${modelPath(id)}`, { method: "DELETE" }),

  // The display name is shared by every pool and Arena Leaderboard.
  renameModel: (id: string, displayName: string): Promise<ArenaModel> =>
    arenaRequest(`/arena/models/${modelPath(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ display_name: displayName }),
    }),
};
