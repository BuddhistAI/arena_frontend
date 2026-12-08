import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { battlesApi } from "../api/battles";
import { useAuth } from "../auth/use-auth-hook";
import type { BattleStartRequest, VoteResult } from "../types/battle";

export const battleKeys = {
  all: ["battles"] as const,
  detail: (id: string) => [...battleKeys.all, "detail", id] as const,
  open: () => [...battleKeys.all, "open"] as const,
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

export const useStartBattle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: BattleStartRequest) => battlesApi.start(request),
    retry: false,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: battleKeys.open() }),
  });
};

// The signed-in user's Open Battle, or null when there is none.
export const useOpenBattle = (enabled: boolean) =>
  useQuery({
    queryKey: battleKeys.open(),
    queryFn: battlesApi.open,
    enabled,
    staleTime: 0,
    retry: false,
  });

// When the page loads for a signed-in user, calls `resume` with their Open
// Battle's id, if they have one, so a refresh or a return visit lands back
// on it. Only once per mount, and not when `showing` (a Battle is already
// on screen).
export const useResumeOpenBattle = (
  showing: boolean,
  resume: (battleId: string) => void
) => {
  const { isAuthenticated } = useAuth();
  const open = useOpenBattle(isAuthenticated);
  const checked = useRef(false);
  useEffect(() => {
    if (checked.current || !open.isSuccess) return;
    checked.current = true;
    if (open.data && !showing) resume(open.data.id);
  }, [open.isSuccess, open.data, showing, resume]);
};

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
