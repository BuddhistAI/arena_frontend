import { useMutation } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { arenaRequest } from "../api/arenaRequest";
import { useAuth } from "../auth/use-auth-hook";
import type { Challenge } from "../types/challenge";
import { ui } from "./ui/styles";

/**
 * Downloads a test's files: the questions, an example of an answers file, a
 * README and any media. A plain link carries no sign-in, so an invite-only
 * test would refuse it: our API checks access first and gives a short-lived
 * storage link, which serves the zip as an attachment, so the page stays.
 */
export function DatasetDownload({ challenge, className = "" }: {
  challenge: Pick<Challenge, "id" | "dataset_download_url">;
  className?: string;
}) {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const download = useMutation({
    mutationFn: () => arenaRequest<{ url: string }>(`${challenge.dataset_download_url}/link`, {}, { signedIn: isAuthenticated }),
    onSuccess: ({ url }) => window.location.assign(url),
  });
  if (!challenge.dataset_download_url) return null;
  return (
    <div className={className}>
      <button type="button" className={`${ui.secondary} w-full sm:w-auto`} title={t("challenges.downloadDatasetTitle")}
        disabled={download.isPending} onClick={() => download.mutate()}>
        <Download className="mr-2 size-4" aria-hidden="true" />
        {t("challenges.downloadDataset")}
      </button>
      {download.error && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">{download.error.message}</p>}
    </div>
  );
}
