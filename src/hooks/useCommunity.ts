import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../auth/use-auth-hook";
import { contributionsApi } from "../api/contributions";
import { communityApi } from "../api/community";
import { platformApi } from "../api/platform";
import { useCurrentUser } from "./useUsers";

/** The Support data (budget, partners, payment page, supporters), shared by
 *  Home and the Support page. */
export function useSupportSummary() {
  return useQuery({
    queryKey: ["platform", "support"],
    queryFn: contributionsApi.support,
    staleTime: 60_000,
    retry: 1,
  });
}

/** Whether the signed-in person is an administrator; false while unknown. */
export function useIsAdmin() {
  const { isAuthenticated } = useAuth();
  const user = useCurrentUser();
  return isAuthenticated && user.data?.data?.role === "admin";
}

/** The number of new items in the Community inbox, for administrators. */
export function useInboxSummary() {
  const isAdmin = useIsAdmin();
  return useQuery({
    queryKey: ["platform", "inbox-summary"],
    queryFn: communityApi.inboxSummary,
    enabled: isAdmin,
    staleTime: 60_000,
    retry: false,
  });
}

/** Tasks with results the visitor can see. An older server has no list:
 *  the query fails quietly and callers show nothing that depends on it. */
export function useRankedTasks() {
  return useQuery({
    queryKey: ["platform", "discovery-tasks"],
    queryFn: ({ signal }) => platformApi.discoveryTasks(signal),
    staleTime: 5 * 60_000,
    retry: false,
  });
}
