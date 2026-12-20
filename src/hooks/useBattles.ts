import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { battlesApi } from "../api/battles";
import { arenaChallengeKeys } from "./useArenaChallenges";
import type { Battle, BattleStartRequest, ResponseNote, ResponseNoteCreate, VoteResult } from "../types/battle";

export const battleKeys = {
  all: ["battles"] as const,
  detail: (id: string) => [...battleKeys.all, "detail", id] as const,
  open: () => [...battleKeys.all, "open"] as const,
  quota: () => [...battleKeys.all, "quota"] as const,
};

// While the limit is reached, how often the quota is asked for again, so
// the Battle button comes back soon after 00:00 UTC.
const QUOTA_POLL_AT_LIMIT_MS = 60_000;

// How often a generating Battle is asked for again.
export const BATTLE_POLL_INTERVAL_MS = 2000;

// One Battle, polled every 2 seconds while it is generating or its outputs
// are being translated.
export const useBattle = (id: string | null) =>
  useQuery({
    queryKey: battleKeys.detail(id ?? ""),
    queryFn: () => battlesApi.get(id as string),
    enabled: id !== null,
    staleTime: 0,
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.status === "generating" || query.state.data?.output_translation === "pending"
        ? BATTLE_POLL_INTERVAL_MS
        : false,
  });

export const useStartBattle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: BattleStartRequest) => battlesApi.start(request),
    retry: false,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: battleKeys.open() });
      queryClient.invalidateQueries({ queryKey: battleKeys.quota() });
    },
  });
};

// The signed-in user's Daily Battle Limit today. A start or a Vote refreshes
// it; so does a Battle failing (`useRefreshQuotaAfterFailure`).
export const useBattleQuota = (enabled: boolean) =>
  useQuery({
    queryKey: battleKeys.quota(),
    queryFn: battlesApi.quota,
    enabled,
    staleTime: 0,
    retry: false,
    refetchInterval: (query) => {
      const quota = query.state.data;
      return quota && !quota.exempt && quota.remaining === 0
        ? QUOTA_POLL_AT_LIMIT_MS
        : false;
    },
  });

// A Failed Battle no longer counts toward the limit: refresh the quota once
// it is shown (`battleId` is the Failed Battle's id).
export const useRefreshQuotaAfterFailure = (battleId: string) => {
  const queryClient = useQueryClient();
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: battleKeys.quota() });
  }, [queryClient, battleId]);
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

// Vote on Battle `id`: the voted Battle (models revealed) replaces the
// cached one, and every other Battle query is refreshed.
export const useVoteOnBattle = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ result, note }: { result: VoteResult; note?: string }) =>
      battlesApi.vote(id, result, note),
    retry: false,
    onSuccess: (voted) => {
      queryClient.setQueryData(battleKeys.detail(id), voted);
      queryClient.invalidateQueries({ queryKey: battleKeys.all });
      // The evaluator's progress, on the Arena Challenge list.
      queryClient.invalidateQueries({ queryKey: arenaChallengeKeys.all });
    },
  });
};

// Skip Battle `id` without voting, with an optional note: the skipped Battle
// replaces the cached one, and every other Battle query is refreshed.
export const useSkipBattle = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (note?: string) => battlesApi.skip(id, note),
    retry: false,
    onSuccess: (skipped) => {
      queryClient.setQueryData(battleKeys.detail(id), skipped);
      queryClient.invalidateQueries({ queryKey: battleKeys.all });
      queryClient.invalidateQueries({ queryKey: arenaChallengeKeys.all });
    },
  });
};

// The notes on Battle `id`'s responses. Each change is saved at once and put
// in the cached Battle.
const useNoteMutation = <Input, Output>(
  id: string,
  save: (input: Input) => Promise<Output>,
  change: (notes: ResponseNote[], saved: Output, input: Input) => ResponseNote[]
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: save,
    retry: false,
    onSuccess: (saved, input) =>
      queryClient.setQueryData<Battle>(
        battleKeys.detail(id),
        (battle) => battle && { ...battle, response_notes: change(battle.response_notes ?? [], saved, input) }
      ),
  });
};

export const useAddResponseNote = (id: string) =>
  useNoteMutation(
    id,
    (note: ResponseNoteCreate) => battlesApi.addNote(id, note),
    (notes, added) =>
      [...notes, added].sort((x, y) => x.side.localeCompare(y.side) || x.start_offset - y.start_offset)
  );

export const useUpdateResponseNote = (id: string) =>
  useNoteMutation(
    id,
    ({ noteId, comment }: { noteId: string; comment: string }) => battlesApi.updateNote(id, noteId, comment),
    (notes, updated) => notes.map((note) => (note.id === updated.id ? updated : note))
  );

export const useDeleteResponseNote = (id: string) =>
  useNoteMutation(
    id,
    (noteId: string) => battlesApi.deleteNote(id, noteId),
    (notes, _, noteId) => notes.filter((note) => note.id !== noteId)
  );
