import { arenaRequest, API_BASE_URL } from "./arenaRequest";
import type {
  Evaluation,
  EvaluationFilters,
  EvaluationList,
  EvaluationMethod,
  PlatformLeaderboard,
  PlatformOptions,
  Term,
  TermKind,
  TermNames,
  TermOverviewItem,
} from "../types/platform";

function filterQuery(filters: EvaluationFilters): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === "") continue;
    if (Array.isArray(value)) {
      value.forEach((item) => query.append(key === "tags" ? "tag" : key, item));
    } else {
      query.set(key, String(value));
    }
  }
  return query.size ? `?${query.toString()}` : "";
}

/** Anonymous reads never send a copied token left in browser storage. */
export const platformApi = {
  options: (signal?: AbortSignal, signedIn = false): Promise<PlatformOptions> =>
    arenaRequest("/platform/options", { signal }, { signedIn }),
  /** Adds a task or tag, or returns the existing one a name belongs to. */
  createTerm: (kind: TermKind, names: TermNames, sourceLanguage: string): Promise<Term> =>
    arenaRequest(
      "/platform/terms",
      { method: "POST", body: JSON.stringify({ kind, names, source_language: sourceLanguage }) },
      { signedIn: true },
    ),
  updateTerm: (kind: TermKind, key: string, names: TermNames): Promise<Term> =>
    arenaRequest(
      `/platform/terms/${kind}/${key.split("/").map(encodeURIComponent).join("/")}`,
      { method: "PATCH", body: JSON.stringify({ names }) },
      { signedIn: true },
    ),
  termOverview: (signal?: AbortSignal): Promise<{ languages: string[]; items: TermOverviewItem[] }> =>
    arenaRequest("/platform/terms", { signal }, { signedIn: true }),
  evaluations: (
    filters: EvaluationFilters = {},
    signal?: AbortSignal,
    signedIn = false,
  ): Promise<EvaluationList> =>
    arenaRequest(
      `/platform/evaluations${filterQuery(filters)}`,
      { signal },
      { signedIn },
    ),
  discovery: (
    filters: EvaluationFilters = {},
    signal?: AbortSignal,
    signedIn = false,
  ): Promise<EvaluationList> =>
    arenaRequest(
      `/platform/discovery${filterQuery(filters)}`,
      { signal },
      { signedIn },
    ),
  /** Tasks that have results the visitor can see, with how many. */
  discoveryTasks: (signal?: AbortSignal): Promise<{ items: { task: string; count: number }[] }> =>
    arenaRequest("/platform/discovery/tasks", { signal }, { signedIn: false }),
  evaluation: (
    id: string,
    signal?: AbortSignal,
    signedIn = false,
    method?: EvaluationMethod,
  ): Promise<Evaluation> =>
    arenaRequest(
      `/platform/evaluations/${encodeURIComponent(id)}${method ? `?method=${method}` : ""}`,
      { signal },
      { signedIn },
    ),
  /** The few questions of a test that visitors without an account may read. */
  samples: (id: string, method: EvaluationMethod, runId: string | null, signal?: AbortSignal): Promise<{ items: { id: string; input: unknown }[]; case_count: number }> =>
    arenaRequest(
      `/platform/evaluations/${encodeURIComponent(id)}/evidence?${new URLSearchParams({ method, ...(runId ? { run_id: runId } : {}), limit: "3" })}`,
      { signal },
      { signedIn: false },
    ),
  leaderboard: (
    id: string,
    method: EvaluationMethod,
    signal?: AbortSignal,
    signedIn = false,
    runId?: string | null,
  ): Promise<PlatformLeaderboard> =>
    arenaRequest(
      `/platform/evaluations/${encodeURIComponent(id)}/leaderboard?${new URLSearchParams({ method, ...(runId && method === "ai" ? { run_id: runId } : {}) })}`,
      { signal },
      { signedIn },
    ),
  downloadLink: (
    id: string,
    submissionId: string,
    signedIn = false,
  ): Promise<{ url: string }> =>
    arenaRequest(
      `/platform/evaluations/${encodeURIComponent(id)}/download-link?${new URLSearchParams({ submission_id: submissionId })}`,
      {},
      { signedIn },
    ),
  skillDownloadLink: (id: string, signedIn = false): Promise<{ url: string }> =>
    arenaRequest(
      `/platform/evaluations/${encodeURIComponent(id)}/skill-download-link`,
      {},
      { signedIn },
    ),
};

/** Public download paths use the existing backend redirect-to-storage contract. */
export function platformDownloadUrl(
  path: string | null | undefined,
): string | undefined {
  if (!path) return undefined;
  if (path.startsWith("/") && !path.startsWith("//"))
    return `${API_BASE_URL.replace(/\/$/, "")}${path}`;
  try {
    const url = new URL(path);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
