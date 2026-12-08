import { useQuery } from "@tanstack/react-query";
import { arenaLeaderboardApi } from "../api/arenaLeaderboard";
import { battleKeys } from "./useBattles";

// Under battleKeys.all: a Vote invalidates every Battle query, and so
// refreshes the Ratings it moved.
export const arenaLeaderboardKeys = {
  forArenaChallenge: (arenaChallengeId: string) =>
    [...battleKeys.all, "leaderboard", arenaChallengeId] as const,
};

// One Arena Challenge's Arena Leaderboard. Public.
export const useArenaLeaderboard = (arenaChallengeId: string) =>
  useQuery({
    queryKey: arenaLeaderboardKeys.forArenaChallenge(arenaChallengeId),
    queryFn: () => arenaLeaderboardApi.get(arenaChallengeId),
    staleTime: 60 * 1000,
    retry: false,
  });
