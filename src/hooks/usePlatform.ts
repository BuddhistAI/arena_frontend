import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useAuth } from "../auth/use-auth-hook";
import { platformApi } from "../api/platform";
import type { EvaluationFilters, EvaluationMethod } from "../types/platform";

export const platformKeys = { all: ["platform"] as const };

function useViewer() {
  const { currentUser, isAuthenticated, isLoading, getToken } = useAuth();
  return {
    key: isAuthenticated ? (currentUser?.id ?? "initializing") : "public",
    signedIn: isAuthenticated,
    ready: !isLoading && (!isAuthenticated || Boolean(currentUser?.id)),
    prepare: async () => {
      if (isAuthenticated && !(await getToken()))
        throw new Error("Your session has expired. Please sign in again.");
    },
  };
}

export function usePlatformOptions() {
  const viewer = useViewer();
  return useQuery({
    queryKey: [...platformKeys.all, viewer.key, "options"],
    queryFn: async ({ signal }) => {
      await viewer.prepare();
      return platformApi.options(signal, viewer.signedIn);
    },
    enabled: viewer.ready,
    staleTime: 60_000,
  });
}

export function usePlatformEvaluations(
  filters: EvaluationFilters = {},
  discovery = false,
  enabled = true,
) {
  const viewer = useViewer();
  return useInfiniteQuery({
    queryKey: [
      ...platformKeys.all,
      viewer.key,
      discovery ? "discovery" : "evaluations",
      filters,
    ],
    queryFn: async ({ signal, pageParam }) => {
      await viewer.prepare();
      const page = {
        ...filters,
        limit: filters.limit ?? 50,
        offset: pageParam,
      };
      return discovery
        ? platformApi.discovery(page, signal, viewer.signedIn)
        : platformApi.evaluations(page, signal, viewer.signedIn);
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, _pages, lastPageOffset) => {
      const nextOffset = lastPageOffset + lastPage.items.length;
      return lastPage.items.length && nextOffset < lastPage.total
        ? nextOffset
        : undefined;
    },
    select: (data) => ({
      items: [
        ...new Map(
          data.pages
            .flatMap((page) => page.items)
            .map((item) => [item.id, item]),
        ).values(),
      ],
      total: data.pages[data.pages.length - 1]?.total ?? 0,
    }),
    enabled: viewer.ready && enabled,
    staleTime: 30_000,
  });
}

export function usePlatformEvaluation(
  id: string | null,
  method?: EvaluationMethod,
) {
  const viewer = useViewer();
  return useQuery({
    queryKey: [...platformKeys.all, viewer.key, "evaluation", id, method],
    queryFn: async ({ signal }) => {
      await viewer.prepare();
      return platformApi.evaluation(id!, signal, viewer.signedIn, method);
    },
    enabled: viewer.ready && !!id,
    staleTime: 30_000,
  });
}

export function usePlatformLeaderboard(
  id: string | null,
  method: EvaluationMethod,
  enabled = true,
  runId?: string | null,
) {
  const viewer = useViewer();
  return useQuery({
    queryKey: [
      ...platformKeys.all,
      viewer.key,
      "leaderboard",
      id,
      method,
      runId ?? null,
    ],
    queryFn: async ({ signal }) => {
      await viewer.prepare();
      return platformApi.leaderboard(
        id!,
        method,
        signal,
        viewer.signedIn,
        runId,
      );
    },
    enabled: viewer.ready && enabled && !!id,
    staleTime: 30_000,
  });
}
