import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { battlesApi } from "../api/battles";
import type { BattleStartRequest, VoteResult } from "../types/battle";

export const battleKeys = {
  all: ["battles"] as const,
  detail: (id: string) => [...battleKeys.all, "detail", id] as const,
};

// How often a generating Battle is asked for again.
export const BATTLE_POLL_INTERVAL_MS = 2000;

// One Battle, polled every 2 seconds while it is generating.
export const useBattle = (id: string | null) =>
  useQuery({
    queryKey: battleKeys.detail(id ?? ""),
    queryFn: () => battlesApi.get(id as string),
    enabled: id !== null,
    staleTime: 0,
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.status === "generating" ? BATTLE_POLL_INTERVAL_MS : false,
  });

export const useStartBattle = () =>
  useMutation({
    mutationFn: (request: BattleStartRequest) => battlesApi.start(request),
    retry: false,
  });

// Vote on Battle `id`: the voted Battle (models revealed) replaces the
// cached one, and every other Battle query is refreshed.
export const useVoteOnBattle = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (result: VoteResult) => battlesApi.vote(id, result),
    retry: false,
    onSuccess: (voted) => {
      queryClient.setQueryData(battleKeys.detail(id), voted);
      queryClient.invalidateQueries({ queryKey: battleKeys.all });
    },
  });
};
