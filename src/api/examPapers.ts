import { arenaRequest } from "./arenaRequest";
import type { QuestionDetails } from "../types/platform";

/** The questions of exam papers (administrators only). A paper is known here
 *  by its ID in the knowledge base's list, for example BB-089. */
export interface PaperSummary {
  paper_id: string;
  version: number;
  question_count: number;
  checked: boolean;
  updated_at: string;
}

export interface PaperQuestion {
  text: string;
  section?: string;
}

export interface PaperContent {
  paper_id: string;
  /** 0 when the paper has no questions yet. */
  version: number;
  questions: PaperQuestion[];
  checked: boolean;
  updated_at: string | null;
}

/** A paper as an evaluation will use it: the server refuses an older version. */
export interface UsedPaper {
  id: string;
  version: number;
  checked: boolean;
}

export interface CombinedQuestions {
  cases: { id: string; input: string; details?: QuestionDetails }[];
  papers: UsedPaper[];
  /** Questions left out because another chosen paper has them too. */
  repeated: number;
}

const request = <T>(path: string, options: { method?: string; body?: string } = {}) =>
  arenaRequest<T>(`/platform/exam-papers${path}`, options, { signedIn: true });

export const examPapersApi = {
  list: async () => (await request<{ items: PaperSummary[] }>("")).items,
  read: (id: string) => request<PaperContent>(`/${id}`),
  save: (id: string, data: { base_version: number; checked: boolean; questions: PaperQuestion[] }) =>
    request<PaperContent>(`/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  combined: (ids: string[]) => request<CombinedQuestions>(`/questions?papers=${ids.join(",")}`),
};
