import { useTranslation } from "react-i18next";
import type { ExamPaper } from "../data/testSets";

/** Names of an exam paper in the interface language. */
export function usePaperName() {
  const { t } = useTranslation();
  const lineage = (paper: ExamPaper) => t(`testSets.papers.lineages.${paper.lineage}`, { defaultValue: paper.lineage });
  const evaluationName = (paper: ExamPaper) => {
    const subject = paper.subject || paper.title;
    return subject
      ? t("testSets.papers.evalName", { id: paper.id, subject })
      : t("testSets.papers.evalNameLineage", { id: paper.id, lineage: lineage(paper) });
  };
  return { lineage, evaluationName };
}
