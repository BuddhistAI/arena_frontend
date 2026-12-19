import { useQuery } from "@tanstack/react-query";
import { arenaChallengesApi } from "../api/arenaChallenges";

export const arenaChallengeKeys = {
  all: ["arenaChallenges"] as const,
  list: () => [...arenaChallengeKeys.all, "list"] as const,
};

// Live and Closed Arena Challenges of the Zero-shot Arena.
export const useArenaChallenges = () =>
  useQuery({
    queryKey: arenaChallengeKeys.list(),
    queryFn: arenaChallengesApi.list,
    staleTime: 60 * 1000,
  });
