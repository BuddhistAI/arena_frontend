import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { apiUrl } from "../../api/challenge";
import { useChallenges } from "../../hooks/useChallenges";
import type { Evaluation } from "../../types/platform";
import { platformStyles as s } from "./platformStyles";

/**
 * Downloads a script-scored evaluation's dataset: everything needed to run
 * inference and submit, never the reference answers. The API redirects to
 * storage, which serves the zip as an attachment, so the page stays.
 *
 * A plain link carries no sign-in, so it is shown only for open evaluations.
 * Every card shares the one cached benchmark list.
 */
export function BenchmarkDatasetDownload({
  evaluation,
}: {
  evaluation: Pick<Evaluation, "name" | "benchmark_id" | "participant_access">;
}) {
  const { t } = useTranslation();
  const benchmarks = useChallenges();
  const path = benchmarks.data?.data.find(
    (benchmark) => benchmark.id === evaluation.benchmark_id,
  )?.dataset_download_url;
  if (!path || evaluation.participant_access !== "public") return null;

  return (
    <a
      className={`${s.textButton} !px-3`}
      href={apiUrl(path)}
      title={t("platform.download.datasetTitle")}
      aria-label={t("platform.download.datasetFor", { name: evaluation.name })}
    >
      <Download size={16} aria-hidden="true" />
      {t("platform.download.dataset")}
    </a>
  );
}
