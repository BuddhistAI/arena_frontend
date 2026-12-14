import type {
  ArenaChallenge,
  ArenaChallengeAccess,
  ArenaChallengeCreateRequest,
  SkillPreview,
  TryPromptRequest,
  TryPromptResult,
} from "../types/arenaChallenge";
import { arenaRequest } from "./arenaRequest";

// Refusals are ArenaRequestError: 403 not an admin, 404 unknown, 409 Closed
// already or has Battles, 422 invalid; for Try prompt also 502 model call
// failed, 503 OPENROUTER_API_KEY not set, 504 model too slow.
const send = <T>(path: string, init: RequestInit): Promise<T> =>
  arenaRequest(`/arena/challenges${path}`, init);

export const arenaChallengesApi = {
  // Live and Closed Arena Challenges, newest first. Public.
  list: (): Promise<ArenaChallenge[]> => send("", { method: "GET" }),

  // Admin: created Live at once; the languages and prompt are then fixed.
  create: (fields: ArenaChallengeCreateRequest): Promise<ArenaChallenge> =>
    send("", { method: "POST", body: JSON.stringify(fields) }),

  // Admin: the name and the card description are the only things that can
  // change; an empty description removes it.
  update: (
    id: string,
    change: { name?: string; description?: string }
  ): Promise<ArenaChallenge> =>
    send(`/${id}`, { method: "PATCH", body: JSON.stringify(change) }),

  // Admin: open it to anyone signed in, or restrict it to its Arena
  // Evaluators. 409 once Closed.
  setAccess: (id: string, access: ArenaChallengeAccess): Promise<ArenaChallenge> =>
    send(`/${id}/access`, { method: "PUT", body: JSON.stringify({ access }) }),

  // Admin: final, there is no reopen.
  close: (id: string): Promise<ArenaChallenge> =>
    send(`/${id}/close`, { method: "POST" }),

  // Admin: refused with 409 once it has Battles.
  remove: (id: string): Promise<void> => send(`/${id}`, { method: "DELETE" }),

  // Admin: read a skill on GitHub and pin its commit. Stores nothing. 400
  // not a skill link or folder, 404 no such repo or branch, 502 GitHub failed.
  previewSkill: (url: string): Promise<SkillPreview> =>
    send("/skill-preview", { method: "POST", body: JSON.stringify({ url }) }),

  // Admin: run a draft prompt once on one model. Stores nothing.
  tryPrompt: (attempt: TryPromptRequest): Promise<TryPromptResult> =>
    send("/try-prompt", { method: "POST", body: JSON.stringify(attempt) }),
};
