import { useId, useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { useAuth } from "../../auth/use-auth-hook";
import { platformApi, platformDownloadUrl } from "../../api/platform";
import { platformStyles as s } from "./platformStyles";
import type { Recommendation } from "../../types/platform";

type DownloadRecord = Pick<
  Recommendation,
  "download_url" | "submission_id" | "skill_download_available"
>;

/** Resolve access on our API first; credentials never go in an attachment URL. */
export function EvaluationDownload({
  evaluationId,
  record,
  label = "Download setup",
  className = "",
}: {
  evaluationId: string;
  record: DownloadRecord;
  label?: string;
  className?: string;
}) {
  const { isAuthenticated, getToken } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  if (!record.download_url && !record.skill_download_available) return null;

  async function download() {
    setPending(true);
    setError(null);
    try {
      if (isAuthenticated && !(await getToken()))
        throw new Error("Please sign in again to download this setup.");
      const submissionId =
        record.submission_id ??
        record.download_url?.match(
          /^\/submissions\/([^/]+)\/download(?:\?.*)?$/,
        )?.[1];
      let path: string | undefined;
      if (record.download_url && submissionId) {
        path = (
          await platformApi.downloadLink(
            evaluationId,
            submissionId,
            isAuthenticated,
          )
        ).url;
      } else if (record.skill_download_available) {
        path = (
          await platformApi.skillDownloadLink(evaluationId, isAuthenticated)
        ).url;
      } else {
        path = record.download_url ?? undefined;
      }
      const href = platformDownloadUrl(path);
      if (!href)
        throw new Error("This setup does not have a valid download link.");
      const link = document.createElement("a");
      link.href = href;
      link.rel = "noopener noreferrer";
      link.referrerPolicy = "no-referrer";
      link.download = "";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Download could not be started. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="inline-flex max-w-full flex-col items-start">
      <button
        type="button"
        className={`${s.secondaryButton} ${className}`}
        disabled={pending}
        onClick={() => {
          void download();
        }}
        aria-busy={pending}
        aria-describedby={error ? id : undefined}
      >
        {pending ? (
          <LoaderCircle className="animate-spin" size={14} aria-hidden="true" />
        ) : (
          <Download size={14} aria-hidden="true" />
        )}
        {pending ? "Preparing…" : label}
      </button>
      {error && (
        <span
          id={id}
          role="alert"
          className="mt-2 max-w-60 text-left text-xs text-red-600 dark:text-red-400"
        >
          {error}
        </span>
      )}
    </span>
  );
}
