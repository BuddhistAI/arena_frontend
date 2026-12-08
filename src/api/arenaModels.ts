import type {
  ArenaModel,
  ArenaModelUpdate,
  OpenRouterList,
} from "../types/arenaModel";
import { getAuthHeaders } from "../lib/auth";

const API_BASE_URL =
  import.meta.env.VITE_SERVER_URL || "https://eval-api.pecha.tools";

// A refused Arena Model Pool call, with the backend's own explanation
// (`detail`) as the message: 503 means OPENROUTER_API_KEY is not set, 502
// that OpenRouter failed, 400/409 that the model cannot be added, 404 that
// the model is not in the pool.
export class ArenaModelPoolError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ArenaModelPoolError";
    this.status = status;
  }
}

const poolError = async (
  response: Response,
  fallback: string
): Promise<ArenaModelPoolError> => {
  let message = `${fallback} (status ${response.status})`;
  try {
    const body = await response.json();
    if (typeof body?.detail === "string") message = body.detail;
  } catch {
    // Not JSON: keep the fallback.
  }
  return new ArenaModelPoolError(response.status, message);
};

const request = async <T>(
  path: string,
  fallback: string,
  init: RequestInit = {}
): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: await getAuthHeaders(),
    });
  } catch {
    throw new Error("Could not reach the server");
  }
  if (!response.ok) throw await poolError(response, fallback);
  return response.json();
};

export const arenaModelsApi = {
  // Every Arena Model in the pool (admin only).
  getPool: (): Promise<ArenaModel[]> =>
    request("/arena/models", "Failed to load the Arena Model Pool"),

  // OpenRouter's text models that are not :free variants, newest first,
  // fetched live, with the pool entries OpenRouter no longer lists (admin
// only).
  getOpenRouterModels: (): Promise<OpenRouterList> =>
    request("/arena/models/openrouter", "Failed to load OpenRouter's models"),

  // Add a model from OpenRouter's list to the pool, enabled (admin only).
  addModel: (id: string): Promise<ArenaModel> =>
    request("/arena/models", "Failed to add the model", {
      method: "POST",
      body: JSON.stringify({ id }),
    }),

  // Change a pool entry's display name or enabled flag (admin only). Model
  // ids contain "/", which the backend route takes as part of the id.
  updateModel: (id: string, changes: ArenaModelUpdate): Promise<ArenaModel> =>
    request(
      `/arena/models/${id.split("/").map(encodeURIComponent).join("/")}`,
      "Failed to update the model",
      { method: "PATCH", body: JSON.stringify(changes) }
    ),
};
