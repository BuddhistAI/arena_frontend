// The test sets catalog, exam papers and partners, kept here since
// 2026-12-23 (before: a branch of the knowledge base). Correct the JSON files by
// hand. In exam-papers.json, never add teachers, students, links to files or
// questions; the institution comes from the header of the paper, else null.
import testSetsFile from "./test-sets.json";
import examPapersFile from "./exam-papers.json";
import partnersFile from "./partners.json";

export interface TestSet {
  name: string;
  url?: string;
  kind: string;
  task?: string;
  traditions: string[];
  detail?: string;
  languages?: string[];
  made_by?: string;
  level?: string;
  format?: string;
  size?: string;
  license?: string;
  access: string;
  use: string;
  where?: string;
  buddhistbench?: "included" | "planned" | "candidate" | string;
  missing?: string;
  checked?: string;
  /** The task's name, also for a set whose task has no ID yet. */
  task_title?: string;
}

export interface ExamPaper {
  id: string;
  lineage: string;
  title: string;
  subject?: string;
  /** The monastery or college, once it is known and may be named. */
  institution?: string | null;
  /** The same name in Tibetan. */
  institution_bo?: string | null;
  year_of_study?: string | null;
  exam_year?: number | string | null;
  format?: string;
  note?: string;
}

export interface Partner {
  name: string;
  url?: string;
  country?: string;
  tradition?: string;
  kind: string;
  roles: string[];
  logo?: string;
  focus?: string;
  about?: string;
  since?: string;
}

// Logos served by this site, so the page does not depend on another host.
const LOCAL_LOGOS: Record<string, string> = {
  "Unione Buddhista Italiana (Italian Buddhist Union)": "/partners/ubi.png",
  "Buddha Educational Foundation": "/partners/budaedu.png",
};

export const KIND_ORDER = ["combined", "exam-papers", "expert-questions", "task-benchmark"];

export const TEST_SETS: TestSet[] = (testSetsFile as { test_sets: TestSet[] }).test_sets;

export const EXAM_PAPERS: ExamPaper[] = (examPapersFile as { papers: ExamPaper[] }).papers;

export const PARTNERS: Partner[] = (partnersFile as { partners: Partner[] }).partners.map(
  (partner) => ({ ...partner, logo: LOCAL_LOGOS[partner.name] ?? partner.logo }),
);

/** Lineages in the order of the most papers first. */
export const LINEAGES: { lineage: string; count: number }[] = Object.entries(
  EXAM_PAPERS.reduce<Record<string, number>>((counts, paper) => {
    counts[paper.lineage] = (counts[paper.lineage] ?? 0) + 1;
    return counts;
  }, {}),
)
  .map(([lineage, count]) => ({ lineage, count }))
  .sort((a, b) => b.count - a.count || a.lineage.localeCompare(b.lineage));
