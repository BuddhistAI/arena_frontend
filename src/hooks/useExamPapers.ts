import { useQuery } from "@tanstack/react-query";
import { examPapersApi } from "../api/examPapers";

/** The exam papers that have questions, for administrators. */
export function useExamPapers(enabled: boolean) {
  return useQuery({
    queryKey: ["exam-papers", "list"],
    queryFn: examPapersApi.list,
    enabled,
    staleTime: 30_000,
    retry: 1,
  });
}
