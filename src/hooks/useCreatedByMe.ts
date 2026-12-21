import { useQuery } from "@tanstack/react-query";
import { contributionsApi } from "../api/contributions";
import { useAuth } from "../auth/use-auth-hook";

/**
 * The evaluations the signed-in person created, not archived, last changed
 * first: one request, shared by "Your evaluations" and the count of what is
 * left to grade.
 */
export const useCreatedByMe = (enabled = true) => {
  const { isAuthenticated, currentUser } = useAuth();
  return useQuery({
    queryKey: ["platform", "createdByMe", currentUser?.id],
    queryFn: () => contributionsApi.createdByMe(),
    enabled: enabled && isAuthenticated && Boolean(currentUser?.id),
    staleTime: 60_000,
    // Without it, the section and the counts wait for the app's 3 retries.
    retry: 1,
  });
};
