import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { arenaRequest } from "../../api/arenaRequest";
import { useAuth } from "../../auth/use-auth-hook";
import { FormFeedback } from "./FormUI";
const root = "/platform/funding";

export function useFunding<T>(path: string) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["funding", currentUser?.id, path],
    queryFn: () => arenaRequest<T>(root + path),
    retry: false,
    gcTime: 0,
  });
  const save = useMutation({
    mutationFn: ({
      route,
      body,
      method = "POST",
    }: {
      route: string;
      body?: unknown;
      method?: string;
    }) => arenaRequest(root + route, { method, body: JSON.stringify(body) }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["funding"] }),
  });
  return {
    ...query,
    save,
    feedback: (
      <FormFeedback
        error={query.error || save.error}
        success={save.isSuccess ? t("studio.saved") : undefined}
      />
    ),
  };
}
