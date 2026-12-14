import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { arenaChallengesApi } from "../api/arenaChallenges";
import type {
  ArenaChallengeAccess,
  ArenaChallengeCreateRequest,
  TryPromptRequest,
} from "../types/arenaChallenge";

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

// Every change refreshes the list, which all admin views read.
const useArenaChallengeMutation = <TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    retry: false,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: arenaChallengeKeys.all }),
  });
};

export const useCreateArenaChallenge = () =>
  useArenaChallengeMutation((fields: ArenaChallengeCreateRequest) =>
    arenaChallengesApi.create(fields)
  );

export const useUpdateArenaChallenge = () =>
  useArenaChallengeMutation(
    ({ id, ...change }: { id: string; name?: string; description?: string }) =>
      arenaChallengesApi.update(id, change)
  );

export const useSetArenaChallengeAccess = () =>
  useArenaChallengeMutation(
    ({ id, access }: { id: string; access: ArenaChallengeAccess }) =>
      arenaChallengesApi.setAccess(id, access)
  );

export const useCloseArenaChallenge = () =>
  useArenaChallengeMutation((id: string) => arenaChallengesApi.close(id));

export const useDeleteArenaChallenge = () =>
  useArenaChallengeMutation((id: string) => arenaChallengesApi.remove(id));

// Try prompt changes nothing on the server, so nothing is refreshed.
export const useTryArenaPrompt = () =>
  useMutation({
    mutationFn: (attempt: TryPromptRequest) =>
      arenaChallengesApi.tryPrompt(attempt),
    retry: false,
  });

// Reading a skill changes nothing on the server, so nothing is refreshed.
export const useSkillPreview = () =>
  useMutation({
    mutationFn: (url: string) => arenaChallengesApi.previewSkill(url),
    retry: false,
  });
