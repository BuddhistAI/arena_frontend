import { hashKey, queryOptions, useQueries, useQuery } from "@tanstack/react-query";
import { useAuth } from "../auth/use-auth-hook";
import i18n from "i18next";
import { platformApi } from "../api/platform";
import type {
  Evaluation,
  EvaluationFilters,
  EvaluationMethod,
} from "../types/platform";
import { rememberTerms } from "../components/platform/termNames";

export const platformKeys = { all: ["platform"] as const };

function useViewer() {
  const { currentUser, isAuthenticated, isLoading, getToken } = useAuth();
  return {
    key: isAuthenticated ? (currentUser?.id ?? "initializing") : "public",
    signedIn: isAuthenticated,
    ready: !isLoading && (!isAuthenticated || Boolean(currentUser?.id)),
    prepare: async () => {
      if (isAuthenticated && !(await getToken()))
        throw new Error(i18n.t("platform.state.sessionExpired"));
    },
  };
}

export function usePlatformOptions() {
  const viewer = useViewer();
  return useQuery({
    queryKey: [...platformKeys.all, viewer.key, "options"],
    queryFn: async ({ signal }) => {
      await viewer.prepare();
      const options = await platformApi.options(signal, viewer.signedIn);
      rememberTerms(options);
      return options;
    },
    enabled: viewer.ready,
    staleTime: 60_000,
  });
}

export type EvaluationSource = "evaluations" | "discovery";

/**
 * One page of evaluations, filtered, sorted and cut by the server. While the
 * next page loads, the previous one stays (`isPlaceholderData`), but only for
 * the same viewer and filters.
 */
export function usePlatformEvaluationPage(
  filters: Omit<EvaluationFilters, "limit" | "offset">,
  page: number,
  pageSize: number,
  source: EvaluationSource = "evaluations",
  enabled = true,
) {
  const viewer = useViewer();
  const listKey = [
    ...platformKeys.all,
    viewer.key,
    "evaluation-page",
    source,
    filters,
    pageSize,
  ];
  return useQuery({
    queryKey: [...listKey, page],
    queryFn: async ({ signal }) => {
      await viewer.prepare();
      return platformApi[source](
        { ...filters, limit: pageSize, offset: (page - 1) * pageSize },
        signal,
        viewer.signedIn,
      );
    },
    placeholderData: (previous, previousQuery) =>
      previousQuery &&
      hashKey(previousQuery.queryKey.slice(0, -1)) === hashKey(listKey)
        ? previous
        : undefined,
    enabled: viewer.ready && enabled,
    staleTime: 30_000,
  });
}

export function usePlatformEvaluation(
  id: string | null,
  method?: EvaluationMethod,
  /** Keep showing the same evaluation while another method's results load. */
  keepWhileSwitching = false,
) {
  const viewer = useViewer();
  const evaluationKey = [...platformKeys.all, viewer.key, "evaluation", id];
  return useQuery({
    queryKey: [...evaluationKey, method],
    placeholderData: (previous: Evaluation | undefined, previousQuery) =>
      keepWhileSwitching &&
      previousQuery &&
      hashKey(previousQuery.queryKey.slice(0, -1)) === hashKey(evaluationKey)
        ? previous
        : undefined,
    queryFn: async ({ signal }) => {
      await viewer.prepare();
      return platformApi.evaluation(id!, signal, viewer.signedIn, method);
    },
    enabled: viewer.ready && !!id,
    staleTime: 30_000,
  });
}

interface LeaderboardRequest {
  id: string | null;
  method: EvaluationMethod;
  runId?: string | null;
  enabled?: boolean;
}

const leaderboardQuery = (viewer: ReturnType<typeof useViewer>, { id, method, runId, enabled = true }: LeaderboardRequest) =>
  queryOptions({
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

export function usePlatformLeaderboard(
  id: string | null,
  method: EvaluationMethod,
  enabled = true,
  runId?: string | null,
) {
  return useQuery(leaderboardQuery(useViewer(), { id, method, runId, enabled }));
}

/** The rankings of several tests, in the order of ``requests``. */
export function usePlatformLeaderboards(requests: LeaderboardRequest[]) {
  const viewer = useViewer();
  return useQueries({ queries: requests.map((request) => leaderboardQuery(viewer, request)) });
}

/** Open evaluations the signed-in person has voted in, to pick up again. */
export function useVotedEvaluations(enabled = true) {
  const viewer = useViewer();
  return useQuery({
    queryKey: [...platformKeys.all, viewer.key, "voted"],
    queryFn: async ({ signal }) => {
      await viewer.prepare();
      const page = await platformApi.evaluations({ method: "human", voted: true, limit: 12 }, signal, true);
      return page.items.filter((evaluation) => evaluation.status === "published" && evaluation.arena_id);
    },
    enabled: enabled && viewer.ready && viewer.signedIn,
    staleTime: 60_000,
  });
}
