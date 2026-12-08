import type {
  Battle,
  BattleQuota,
  BattleStartRequest,
  BattleStarted,
  VoteResult,
} from "../types/battle";
import { getAuthHeaders } from "../lib/auth";

const API_BASE_URL =
  import.meta.env.VITE_SERVER_URL || "https://eval-api.pecha.tools";

const BASE = `${API_BASE_URL}/arena/battles`;

// A refused Battle request: `status` is the HTTP status (401 signed out,
// 400 empty or too-long text, 404 unknown, 409 Closed Arena Challenge or an
// Open Battle to vote on first (`body.battle_id`), 429 Daily Battle Limit
// reached (`body.limit`, `used`, `resets_at`), 503 the Arena cannot reach
// models), `message` the backend's detail and `body` the whole JSON error
// body, for errors that carry more than a detail.
export class BattleRequestError extends Error {
  status: number;
  body: Record<string, unknown>;

  constructor(status: number, message: string, body: Record<string, unknown>) {
    super(message);
    this.name = "BattleRequestError";
    this.status = status;
    this.body = body;
  }
}

// The user's Open Battle that refused a start (409 with `battle_id`), or
// null for any other error.
export const openBattleIdOf = (error: unknown): string | null =>
  error instanceof BattleRequestError &&
  error.status === 409 &&
  typeof error.body.battle_id === "string"
    ? error.body.battle_id
    : null;

// When the Daily Battle Limit that refused a start (429) resets, or null for
// any other error.
export const dailyLimitResetOf = (error: unknown): string | null =>
  error instanceof BattleRequestError &&
  error.status === 429 &&
  typeof error.body.resets_at === "string"
    ? error.body.resets_at
    : null;

const requestError = async (response: Response) => {
  let body: Record<string, unknown> = {};
  try {
    body = (await response.json()) ?? {};
  } catch {
    // Not JSON: fall back to the status.
  }
  const detail = typeof body.detail === "string" ? body.detail : undefined;
  return new BattleRequestError(
    response.status,
    detail || `Request failed (status ${response.status})`,
    body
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

export const battlesApi = {
  // Queues the Battle for generation and answers at once (202).
  start: (request: BattleStartRequest): Promise<BattleStarted> =>
    send("", { method: "POST", body: JSON.stringify(request) }),

  // The signed-in user's Open Battle (generating or ready), models hidden,
  // or null when there is none (204).
  open: async (): Promise<Battle | null> =>
    (await send<Battle | undefined>("/open", { method: "GET" })) ?? null,

  // The signed-in user's Daily Battle Limit today.
  quota: (): Promise<BattleQuota> => send("/quota", { method: "GET" }),

  // The starter's (or an admin's) view of one Battle.
  get: (id: string): Promise<Battle> => send(`/${id}`, { method: "GET" }),

  // The starter's one Vote on a ready Battle (403 not the starter, 409 not
  // ready or already voted). Answers with the voted Battle, models revealed.
  vote: (id: string, result: VoteResult): Promise<Battle> =>
    send(`/${id}/vote`, { method: "POST", body: JSON.stringify({ result }) }),
};
