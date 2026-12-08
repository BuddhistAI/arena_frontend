// The public Arena Leaderboard (no sign-in needed).
import type { ArenaLeaderboardEntry } from "../types/arenaLeaderboard";
import { ArenaChallengeRequestError } from "./arenaChallenges";

const API_BASE_URL =
  import.meta.env.VITE_SERVER_URL || "https://eval-api.pecha.tools";

export const arenaLeaderboardApi = {
  // 404 for an unknown Arena Challenge.
  get: async (arenaChallengeId: string): Promise<ArenaLeaderboardEntry[]> => {
    const response = await fetch(
      `${API_BASE_URL}/arena/challenges/${encodeURIComponent(arenaChallengeId)}/leaderboard`
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = typeof body?.detail === "string" ? body.detail : undefined;
      throw new ArenaChallengeRequestError(
        response.status,
        detail || `Request failed (status ${response.status})`
      );
    }
    return body as ArenaLeaderboardEntry[];
  },
};
