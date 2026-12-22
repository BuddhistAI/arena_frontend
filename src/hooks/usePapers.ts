import { useQuery } from "@tanstack/react-query";
import { papersApi } from "../api/papers";
import { useAuth } from "../auth/use-auth-hook";

const useReader = () => {
  const { isAuthenticated, isLoading, currentUser } = useAuth();
  return {
    key: isAuthenticated ? currentUser?.id ?? "initializing" : "public",
    signedIn: isAuthenticated,
    ready: !isLoading && (!isAuthenticated || Boolean(currentUser?.id)),
  };
};

/** The person's own papers and those shared with everyone. */
export function usePapers() {
  const reader = useReader();
  return useQuery({
    queryKey: ["platform", "papers", reader.key],
    queryFn: () => papersApi.list(reader.signedIn),
    enabled: reader.ready,
    staleTime: 60_000,
    retry: 1,
  });
}

export function usePaper(id: string | null | undefined) {
  const reader = useReader();
  return useQuery({
    queryKey: ["platform", "paper", reader.key, id],
    queryFn: () => papersApi.paper(id ?? "", reader.signedIn),
    enabled: reader.ready && Boolean(id),
    retry: 1,
  });
}
