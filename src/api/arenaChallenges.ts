import type {
  ArenaChallenge,
  ArenaChallengeCreateRequest,
  TryPromptRequest,
  TryPromptResult,
} from "../types/arenaChallenge";
import { getAuthHeaders } from "../lib/auth";

const API_BASE_URL =
  import.meta.env.VITE_SERVER_URL || "https://eval-api.pecha.tools";

const BASE = `${API_BASE_URL}/arena/challenges`;

// A refused Arena Challenge request: `status` is the HTTP status (403 not an
// admin, 404 unknown, 409 Closed already or has Battles, 422 invalid; for
// Try prompt also 502 model call failed, 503 OPENROUTER_API_KEY not set, 504
// model too slow) and `message` the backend's detail.
export class ArenaChallengeRequestError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ArenaChallengeRequestError";
    this.status = status;
  }
}

// FastAPI's detail is a string, or for 422 a list of {loc, msg}.
const detailMessage = (detail: unknown): string | undefined => {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item: { loc?: unknown[]; msg?: string }) => {
        const field = item.loc?.[item.loc.length - 1];
        return field ? `${String(field)}: ${item.msg}` : item.msg;
      })
      .join("; ");
  }
  return undefined;
};

const requestError = async (response: Response) => {
  let message: string | undefined;
  try {
    message = detailMessage((await response.json())?.detail);
  } catch {
    // Not JSON: fall back to the status.
  }
  return new ArenaChallengeRequestError(
    response.status,
    message || `Request failed (status ${response.status})`
  );
};

const send = async <T>(path: string, init: RequestInit): Promise<T> => {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: await getAuthHeaders(),
  });
  if (!response.ok) {
    throw await requestError(response);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
};

export const arenaChallengesApi = {
  // Live and Closed Arena Challenges, newest first. Public.
  list: (): Promise<ArenaChallenge[]> => send("", { method: "GET" }),

  // Admin: created Live at once; the languages and prompt are then fixed.
  create: (fields: ArenaChallengeCreateRequest): Promise<ArenaChallenge> =>
    send("", { method: "POST", body: JSON.stringify(fields) }),

  // Admin: the name is the only thing that can change.
  rename: (id: string, name: string): Promise<ArenaChallenge> =>
    send(`/${id}`, { method: "PATCH", body: JSON.stringify({ name }) }),

  // Admin: final, there is no reopen.
  close: (id: string): Promise<ArenaChallenge> =>
    send(`/${id}/close`, { method: "POST" }),

  // Admin: refused with 409 once it has Battles.
  remove: (id: string): Promise<void> => send(`/${id}`, { method: "DELETE" }),

  // Admin: run a draft prompt once on one model. Stores nothing.
  tryPrompt: (attempt: TryPromptRequest): Promise<TryPromptResult> =>
    send("/try-prompt", { method: "POST", body: JSON.stringify(attempt) }),
};
