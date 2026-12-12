import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { arenaEvaluatorsApi } from "../api/arenaEvaluators";

export const arenaEvaluatorKeys = {
  all: ["arenaEvaluators"] as const,
  of: (arenaChallengeId: string) => [...arenaEvaluatorKeys.all, arenaChallengeId] as const,
};

// One Arena Challenge's Arena Evaluators, with their Votes there.
export const useArenaEvaluators = (arenaChallengeId: string, enabled = true) =>
  useQuery({
    queryKey: arenaEvaluatorKeys.of(arenaChallengeId),
    queryFn: () => arenaEvaluatorsApi.list(arenaChallengeId),
    enabled,
    retry: false,
  });

const useEvaluatorMutation = <TVariables, TResult>(
  arenaChallengeId: string,
  mutationFn: (variables: TVariables) => Promise<TResult>
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    retry: false,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: arenaEvaluatorKeys.of(arenaChallengeId) }),
  });
};

export const useAddArenaEvaluator = (arenaChallengeId: string) =>
  useEvaluatorMutation(arenaChallengeId, (user: string) =>
    arenaEvaluatorsApi.add(arenaChallengeId, user)
  );

export const useRemoveArenaEvaluator = (arenaChallengeId: string) =>
  useEvaluatorMutation(arenaChallengeId, (userId: string) =>
    arenaEvaluatorsApi.remove(arenaChallengeId, userId)
  );
