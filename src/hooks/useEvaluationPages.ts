import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import type { EvaluationFilters } from "../types/platform";
import { usePlatformEvaluationPage, type EvaluationSource } from "./usePlatform";

const PAGE_SIZE = 10;

/**
 * A list of evaluations in pages of ten (or ``pageSize``), with the page number kept in the URL.
 * The server filters, sorts and cuts the list; this only asks for one page.
 */
export function useEvaluationPages(
  filters: Omit<EvaluationFilters, "limit" | "offset">,
  {
    source = "evaluations",
    param = "page",
    onLeavePage,
    pageSize = PAGE_SIZE,
  }: {
    source?: EvaluationSource;
    /** The URL parameter that holds this list's page number. */
    param?: string;
    /** Removes from the URL what belongs to the page being left. */
    onLeavePage?: (params: URLSearchParams) => void;
    /** How many evaluations one page holds. */
    pageSize?: number;
  } = {},
) {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Math.floor(Number(params.get(param))) || 1);
  const query = usePlatformEvaluationPage(filters, page, pageSize, source);
  const total = query.data?.total ?? 0;

  // A page past the end (an old link, or a list that got shorter) opens the
  // last one.
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const pastEnd =
    query.isSuccess && !query.isPlaceholderData && page > lastPage;
  useEffect(() => {
    if (!pastEnd) return;
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (lastPage > 1) next.set(param, String(lastPage));
        else next.delete(param);
        return next;
      },
      { replace: true },
    );
  }, [pastEnd, lastPage, param, setParams]);

  /** Put this on an element at the top of the list. */
  const top = useRef<HTMLDivElement>(null);
  function showPage(next: number) {
    setParams((current) => {
      const updated = new URLSearchParams(current);
      onLeavePage?.(updated);
      if (next > 1) updated.set(param, String(next));
      else updated.delete(param);
      return updated;
    }, { state: { samePage: true } });
    top.current?.scrollIntoView?.({ block: "start" });
  }

  return {
    items: query.data?.items ?? [],
    total,
    // Pending also covers the moment before the sign-in check is done, when
    // an empty list would wrongly say that nothing matches.
    loading: query.isPending || pastEnd,
    /** The previous page is still shown while the next one loads. */
    changing: query.isPlaceholderData,
    error: query.error,
    isFetching: query.isFetching,
    refetch: query.refetch,
    top,
    pagination: { page, pageSize, total, onChange: showPage },
  };
}
