// Exam papers grouped by the college or monastery that wrote them.
import { EXAM_PAPERS, type ExamPaper } from "./index";

export interface PaperCollection {
  institution: string;
  institution_bo?: string | null;
  papers: ExamPaper[];
}

export const COLLECTIONS: PaperCollection[] = Object.values(
  EXAM_PAPERS.reduce<Record<string, PaperCollection>>((groups, paper) => {
    if (!paper.institution) return groups;
    const group = (groups[paper.institution] ??= { institution: paper.institution, institution_bo: paper.institution_bo, papers: [] });
    group.papers.push(paper);
    return groups;
  }, {}),
);

export const paperById = (id: string) => EXAM_PAPERS.find((paper) => paper.id === id);

/** What all these papers have in common, as an evaluation's source details. */
export function sharedSource(ids: string[]) {
  const papers = ids.map(paperById).filter((paper): paper is ExamPaper => Boolean(paper));
  const same = (value: (paper: ExamPaper) => string | number | null | undefined) => {
    const first = papers.length ? value(papers[0]) : undefined;
    return first && papers.every((paper) => value(paper) === first) ? String(first) : undefined;
  };
  return {
    tradition: same((paper) => paper.lineage),
    college: same((paper) => paper.institution),
    subject: same((paper) => paper.subject),
    class_level: same((paper) => paper.year_of_study),
    year: same((paper) => paper.exam_year),
  };
}
