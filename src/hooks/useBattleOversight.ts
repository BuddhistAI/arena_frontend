import { useQuery } from "@tanstack/react-query";
import { battleOversightApi } from "../api/battleOversight";
import { battleKeys } from "./useBattles";

export const battleOversightKeys = {
  forArenaChallenge: (arenaChallengeId: string) =>
    [...battleKeys.all, "admin", "arenaChallenge", arenaChallengeId] as const,
};

// Admin list of one Arena Challenge's Battles. Pass `enabled: false` for
// non-admins, who would get 403.
export const useArenaChallengeBattles = (
  arenaChallengeId: string | null,
  enabled: boolean
) =>
  useQuery({
    queryKey: battleOversightKeys.forArenaChallenge(arenaChallengeId ?? ""),
    queryFn: () =>
      battleOversightApi.listForArenaChallenge(arenaChallengeId as string),
    enabled: enabled && arenaChallengeId !== null,
    staleTime: 0,
    retry: false,
  });
