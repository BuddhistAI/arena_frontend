import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { arenaModelsApi } from "../api/arenaModels";
import type { ArenaModelUpdate } from "../types/arenaModel";

export const arenaModelKeys = {
  all: ["arenaModels"] as const,
  pool: () => [...arenaModelKeys.all, "pool"] as const,
  openRouter: () => [...arenaModelKeys.all, "openrouter"] as const,
};

export const useArenaModelPool = (enabled = true) =>
  useQuery({
    queryKey: arenaModelKeys.pool(),
    queryFn: arenaModelsApi.getPool,
    enabled,
    retry: false,
  });

// OpenRouter's list is fetched live each time the pool or the Add model view
// opens.
export const useOpenRouterModels = (enabled: boolean) =>
  useQuery({
    queryKey: arenaModelKeys.openRouter(),
    queryFn: arenaModelsApi.getOpenRouterModels,
    enabled,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });

export const useAddArenaModel = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: arenaModelsApi.addModel,
    retry: false,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: arenaModelKeys.all });
    },
  });
};

export const useUpdateArenaModel = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: ArenaModelUpdate }) =>
      arenaModelsApi.updateModel(id, changes),
    retry: false,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: arenaModelKeys.all });
    },
  });
};
