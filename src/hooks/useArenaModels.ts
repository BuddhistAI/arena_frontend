import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { arenaModelsApi } from "../api/arenaModels";

export const arenaModelKeys = {
  all: ["arenaModels"] as const,
  openRouter: () => [...arenaModelKeys.all, "openrouter"] as const,
  pools: () => [...arenaModelKeys.all, "pool"] as const,
  pool: (arenaChallengeId: string) => [...arenaModelKeys.pools(), arenaChallengeId] as const,
  poolOpenRouter: (arenaChallengeId: string) =>
    [...arenaModelKeys.pool(arenaChallengeId), "openrouter"] as const,
};

// OpenRouter's lists are fetched live each time a view needing one opens.
const live = { retry: false, staleTime: 0, gcTime: 0 } as const;

export const useOpenRouterModels = (enabled: boolean) =>
  useQuery({
    queryKey: arenaModelKeys.openRouter(),
    queryFn: arenaModelsApi.getOpenRouterModels,
    enabled,
    ...live,
  });

export const useArenaModelPool = (arenaChallengeId: string, enabled = true) =>
  useQuery({
    queryKey: arenaModelKeys.pool(arenaChallengeId),
    queryFn: () => arenaModelsApi.getPool(arenaChallengeId),
    enabled,
    retry: false,
  });

export const usePoolOpenRouterModels = (arenaChallengeId: string, enabled: boolean) =>
  useQuery({
    queryKey: arenaModelKeys.poolOpenRouter(arenaChallengeId),
    queryFn: () => arenaModelsApi.getPoolOpenRouterModels(arenaChallengeId),
    enabled,
    ...live,
  });

const usePoolMutation = <TVariables, TResult>(
  arenaChallengeId: string,
  mutationFn: (variables: TVariables) => Promise<TResult>
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    retry: false,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: arenaModelKeys.pool(arenaChallengeId) }),
  });
};

export const useAddArenaModel = (arenaChallengeId: string) =>
  usePoolMutation(arenaChallengeId, (id: string) =>
    arenaModelsApi.addModel(arenaChallengeId, id)
  );

export const useRemoveArenaModel = (arenaChallengeId: string) =>
  usePoolMutation(arenaChallengeId, (id: string) =>
    arenaModelsApi.removeModel(arenaChallengeId, id)
  );

// A display name shows in every pool, so every pool is refreshed.
export const useRenameArenaModel = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, displayName }: { id: string; displayName: string }) =>
      arenaModelsApi.renameModel(id, displayName),
    retry: false,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: arenaModelKeys.pools() }),
  });
};
