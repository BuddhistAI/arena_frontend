import type {
  Battle,
  BattleQuota,
  BattleStartRequest,
  BattleStarted,
  ResponseNote,
  ResponseNoteCreate,
  VoteResult,
} from "../types/battle";
import { ArenaRequestError, arenaRequest } from "./arenaRequest";

// Refusals are ArenaRequestError: 401 signed out, 400 empty or too-long
// text, 404 unknown, 409 Closed Arena Challenge or an Open Battle to vote on
// first (`body.battle_id`), 429 Daily Battle Limit reached (`body.limit`,
// `used`, `resets_at`), 503 the Arena cannot reach models.

// The user's Open Battle that refused a start (409 with `battle_id`), or
// null for any other error.
export const openBattleIdOf = (error: unknown): string | null =>
  error instanceof ArenaRequestError &&
  error.status === 409 &&
  typeof error.body.battle_id === "string"
    ? error.body.battle_id
    : null;

// When the Daily Battle Limit that refused a start (429) resets, or null for
// any other error.
export const dailyLimitResetOf = (error: unknown): string | null =>
  error instanceof ArenaRequestError &&
  error.status === 429 &&
  typeof error.body.resets_at === "string"
    ? error.body.resets_at
    : null;

const send = <T>(path: string, init: RequestInit): Promise<T> =>
  arenaRequest(`/arena/battles${path}`, init);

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
  // An optional note goes with it.
  vote: (id: string, result: VoteResult, note?: string): Promise<Battle> =>
    send(`/${id}/vote`, {
      method: "POST",
      body: JSON.stringify(note ? { result, note } : { result }),
    }),

  // The starter moves on from their Open Battle (generating or ready)
  // without voting: no Rating moves (403 not the starter, 409 not Open).
  skip: (id: string, note?: string): Promise<Battle> =>
    send(`/${id}/skip`, { method: "POST", body: JSON.stringify(note ? { note } : {}) }),

  // The starter's notes on words of a response: added and deleted before the
  // Vote or the Skip (409 afterwards), updated at any time.
  addNote: (id: string, note: ResponseNoteCreate): Promise<ResponseNote> =>
    send(`/${id}/notes`, { method: "POST", body: JSON.stringify(note) }),

  updateNote: (id: string, noteId: string, comment: string): Promise<ResponseNote> =>
    send(`/${id}/notes/${noteId}`, { method: "PATCH", body: JSON.stringify({ comment }) }),

  deleteNote: (id: string, noteId: string): Promise<void> =>
    send(`/${id}/notes/${noteId}`, { method: "DELETE" }),
};
