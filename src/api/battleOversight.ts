// Admin Battle oversight (backend GET /arena/challenges/{id}/battles).
import type { BattleAdminView } from "../types/battle";
import { arenaRequest } from "./arenaRequest";

export const battleOversightApi = {
  // Every Battle of the Arena Challenge, newest first (admin only: 403
  // otherwise, 404 for an unknown Arena Challenge).
  listForArenaChallenge: (arenaChallengeId: string): Promise<BattleAdminView[]> =>
    arenaRequest(`/arena/challenges/${encodeURIComponent(arenaChallengeId)}/battles`),
};
