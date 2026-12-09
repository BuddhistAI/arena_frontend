// The public Arena Leaderboard (no sign-in needed).
import type { ArenaLeaderboardEntry } from "../types/arenaLeaderboard";
import { arenaRequest } from "./arenaRequest";

export const arenaLeaderboardApi = {
  // 404 for an unknown Arena Challenge.
  get: (arenaChallengeId: string): Promise<ArenaLeaderboardEntry[]> =>
    arenaRequest(
      `/arena/challenges/${encodeURIComponent(arenaChallengeId)}/leaderboard`,
      {},
      { signedIn: false }
    ),
};
