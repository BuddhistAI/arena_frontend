import { API_BASE_URL, ArenaRequestError, arenaRequest } from "./arenaRequest";
import { getAuthHeaders } from "../lib/auth";
import i18n from "i18next";
import type { OpenRouterList } from "../types/arenaModel";
import type { TermNames } from "../types/platform";
import type {
  AiEvaluationRun,
  OfficialPackage,
  OfficialUpload,
  SkillCollection,
  PackageVersion,
  AiRunRequest,
  AiRunEstimate,
  BudgetUpdate,
  DatasetVersion,
  EvaluationDraft,
  EvaluationMember,
  FundingPledge,
  FundingPledgeRequest,
  FundingSummary,
  ItemsResponse,
  ManagedEvaluation,
  ModelAssistantContext,
  ModelAssistantReply,
  ModelAssistantRequest,
  ModelSuggestions,
  ResourceEntry,
  ResourceSuggestion,
  ResourceSuggestionRequest,
  ResourceWriteRequest,
  ManagedResource,
  ReusableRun,
  TestCaseContribution,
} from "../types/contributions";

export const json = <T>(
  path: string,
  method = "GET",
  data?: unknown,
  signedIn = true,
) =>
  arenaRequest<T>(
    `/platform${path}`,
    {
      method,
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    },
    { signedIn },
  );

const items = <T>(response: ItemsResponse<T> | T[]): T[] =>
  Array.isArray(response) ? response : response.items;

export const upload = async <T>(path: string, data: FormData): Promise<T> => {
  const headers = await getAuthHeaders("multipart");
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/platform${path}`, {
      method: "POST",
      headers,
      body: data,
    });
  } catch {
    throw new Error(i18n.t("pages.errors.uploadUnreachable"));
  }
  if (!response.ok) {
    let body: Record<string, unknown> = {};
    try {
      body = await response.json();
    } catch {
      /* Keep the HTTP status. */
    }
    const detail = body.detail;
    let message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail
              .map((entry: { msg?: string }) => entry.msg)
              .filter(Boolean)
              .join("; ")
          : i18n.t("pages.errors.uploadStatus", { status: response.status });
    if (detail && typeof detail === "object" && !Array.isArray(detail)) {
      const problem = detail as {
        message?: string;
        errors?: { field?: string; message?: string; line?: number }[];
      };
      const issues = Array.isArray(problem.errors)
        ? problem.errors
            .slice(0, 10)
            .map((issue) =>
              i18n.t(issue.line ? "pages.errors.uploadIssueLine" : "pages.errors.uploadIssue", {
                field: issue.field || i18n.t("pages.errors.uploadIssueFile"),
                line: issue.line,
                message: issue.message || i18n.t("pages.errors.uploadIssueInvalid"),
              }),
            )
            .join("; ")
        : "";
      message = [problem.message, issues].filter(Boolean).join(" ") || message;
    }
    throw new ArenaRequestError(response.status, message, body);
  }
  return response.json() as Promise<T>;
};

export interface QuestionPreview {
  count: number;
  input_chars: number;
  references: number;
  reference_chars: number;
}

export const contributionsApi = {
  publicModelUsage: () => json<Record<string, number>>("/models/public-usage"),
  previewQuestions: (file: File) => {
    const body = new FormData();
    body.set("file", file);
    return upload<QuestionPreview>("/question-preview", body);
  },
  createWithInputs: (draft: EvaluationDraft, files: FormData) => {
    files.set("setup", JSON.stringify(draft));
    return upload<ManagedEvaluation>("/evaluations/with-inputs", files);
  },
  packages: () => json<PackageVersion[]>("/packages"),
  harnesses: () => json<string[]>("/harnesses"),
  uploadPackage: (data: FormData) => upload<PackageVersion>("/packages", data),
  deletePackage: (id: string) => json<void>(`/packages/${encodeURIComponent(id)}`, "DELETE"),
  officialPackages: () => json<OfficialPackage[]>("/admin/packages"),
  uploadOfficialPackages: (data: FormData) => upload<OfficialUpload>("/admin/packages", data),
  setOfficialVisibility: (id: string, shared: boolean) =>
    json<OfficialPackage>(`/admin/packages/${encodeURIComponent(id)}`, "PATCH", { shared }),
  /** Move an official skill to a collection, or out of its one with null. */
  setOfficialCollection: (id: string, collectionId: string | null) =>
    json<OfficialPackage>(`/admin/packages/${encodeURIComponent(id)}`, "PATCH", { collection_id: collectionId }),
  skillCollections: () => json<SkillCollection[]>("/admin/skill-collections"),
  createSkillCollection: (names: TermNames) => json<SkillCollection>("/admin/skill-collections", "POST", { names }),
  renameSkillCollection: (id: string, names: TermNames) =>
    json<SkillCollection>(`/admin/skill-collections/${encodeURIComponent(id)}`, "PATCH", { names }),
  deleteSkillCollection: (id: string) => json<void>(`/admin/skill-collections/${encodeURIComponent(id)}`, "DELETE"),
  downloadPackage: async (id: string) => {
    const headers = await getAuthHeaders("none");
    const response = await fetch(`${API_BASE_URL}/platform/packages/${id}/download`, { headers });
    if (!response.ok) throw new Error(i18n.t("pages.errors.packageDownload"));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await response.blob());
    link.download = `${id}.zip`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  },
  evaluationPage: (mine: boolean, offset = 0, q = "") =>
    json<ItemsResponse<ManagedEvaluation>>(
      `/evaluations?${new URLSearchParams({ mine: String(mine), limit: "50", offset: String(offset), ...(q ? { q } : {}) })}`,
    ),
  /** The evaluations the signed-in person created themselves, not archived, last changed first (drafts too). */
  createdByMe: (limit = 10) =>
    json<ItemsResponse<ManagedEvaluation>>(
      `/evaluations?${new URLSearchParams({ mine: "true", owned: "true", sort: "updated", active: "true", limit: String(limit) })}`,
    ),
  mine: async () =>
    items(
      await json<ItemsResponse<ManagedEvaluation> | ManagedEvaluation[]>(
        "/evaluations?mine=true",
      ),
    ),
  evaluations: async () =>
    items(
      await json<ItemsResponse<ManagedEvaluation> | ManagedEvaluation[]>(
        "/evaluations",
      ),
    ),
  evaluation: (id: string, signedIn = true) =>
    json<ManagedEvaluation>(
      `/evaluations/${encodeURIComponent(id)}`,
      "GET",
      undefined,
      signedIn,
    ),
  createEvaluation: (draft: EvaluationDraft) =>
    json<ManagedEvaluation>("/evaluations", "POST", draft),
  updateEvaluation: (id: string, draft: Partial<EvaluationDraft>) =>
    json<ManagedEvaluation>(
      `/evaluations/${encodeURIComponent(id)}`,
      "PATCH",
      draft,
    ),
  publishEvaluation: (id: string) =>
    json<ManagedEvaluation>(
      `/evaluations/${encodeURIComponent(id)}/publish`,
      "POST",
    ),
  nextVersion: (id: string) =>
    json<ManagedEvaluation>(
      `/evaluations/${encodeURIComponent(id)}/next-version`,
      "POST",
    ),
  availableModels: () => json<OpenRouterList>("/models"),
  /** AIs to compare and AI judges, chosen from results and prices, without an AI. */
  modelSuggestions: (context: ModelAssistantContext, count: number) =>
    json<ModelSuggestions>("/model-suggestions", "POST", { context, count }),
  /** The person's own provider keys, masked: with one, their own account can pay for AI answers. */
  ownKeys: () => json<{ key: string | null; providers?: { key: string | null }[] }>("/funding"),
  /** Who pays for a test: this site, a sponsor or the owner's own account. */
  payer: (id: string) =>
    json<{ source: string; budget: number; personal_spent: number }>(`/funding/evaluation/${encodeURIComponent(id)}`),
  modelAssistant: (body: ModelAssistantRequest) =>
    json<ModelAssistantReply>("/model-assistant", "POST", body),
  attachBenchmark: (id: string, data: FormData) =>
    upload<ManagedEvaluation>(
      `/evaluations/${encodeURIComponent(id)}/benchmark`,
      data,
    ),
  members: async (id: string) =>
    items(
      await json<ItemsResponse<EvaluationMember> | EvaluationMember[]>(
        `/evaluations/${encodeURIComponent(id)}/members`,
      ),
    ),
  addMember: (id: string, usernameOrEmail: string) =>
    json<ItemsResponse<EvaluationMember>>(
      `/evaluations/${encodeURIComponent(id)}/members`,
      "POST",
      { username_or_email: usernameOrEmail },
    ),
  removeMember: (id: string, userId: string) =>
    json<void>(
      `/evaluations/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`,
      "DELETE",
    ),
  uploadMemberPhoto: (id: string, userId: string, photo: File) => {
    const body = new FormData();
    body.append("file", photo);
    return upload<{ photo_url: string }>(
      `/evaluations/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}/photo`,
      body,
    );
  },
  removeMemberPhoto: (id: string, userId: string) =>
    json<void>(
      `/evaluations/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}/photo`,
      "DELETE",
    ),
  contributions: async (id: string) =>
    items(
      await json<ItemsResponse<TestCaseContribution> | TestCaseContribution[]>(
        `/evaluations/${encodeURIComponent(id)}/contributions`,
      ),
    ),
  addContribution: (id: string, data: FormData) =>
    upload<TestCaseContribution>(
      `/evaluations/${encodeURIComponent(id)}/contributions`,
      data,
    ),
  reviewContribution: (
    id: string,
    decision: "accepted" | "rejected",
    note: string,
  ) =>
    json<TestCaseContribution>(
      `/contributions/${encodeURIComponent(id)}/review`,
      "POST",
      { decision, note },
    ),
  runs: async (id: string, signedIn = true) =>
    items(
      await json<ItemsResponse<AiEvaluationRun> | AiEvaluationRun[]>(
        `/evaluations/${encodeURIComponent(id)}/runs`,
        "GET",
        undefined,
        signedIn,
      ),
    ),
  createRun: (id: string, request: AiRunRequest) =>
    json<AiEvaluationRun>(
      `/evaluations/${encodeURIComponent(id)}/runs`,
      "POST",
      request,
    ),
  estimateRun: (id: string, request: AiRunRequest) =>
    json<AiRunEstimate>(
      `/evaluations/${encodeURIComponent(id)}/run-estimate`,
      "POST",
      request,
    ),
  reusableRuns: async (id: string) =>
    items(
      await json<ItemsResponse<ReusableRun>>(
        `/evaluations/${encodeURIComponent(id)}/reusable-runs`,
      ),
    ),
  run: (id: string, signedIn = true) =>
    json<AiEvaluationRun>(
      `/runs/${encodeURIComponent(id)}`,
      "GET",
      undefined,
      signedIn,
    ),
  cancelRun: (id: string) =>
    json<AiEvaluationRun>(`/runs/${encodeURIComponent(id)}/cancel`, "POST"),
  versions: async (id: string) =>
    items(
      await json<ItemsResponse<DatasetVersion> | DatasetVersion[]>(
        `/evaluations/${encodeURIComponent(id)}/versions`,
      ),
    ),
  downloadDataset: async (id: string, version?: number): Promise<Blob> => {
    const headers = await getAuthHeaders("none");
    let response: Response;
    try {
      response = await fetch(
        `${API_BASE_URL}/platform/evaluations/${encodeURIComponent(id)}/dataset${version == null ? "" : `?version=${version}`}`,
        { headers },
      );
    } catch {
      throw new Error(i18n.t("pages.errors.datasetUnreachable"));
    }
    if (!response.ok)
      throw new Error(
        i18n.t("pages.errors.datasetStatus", { status: response.status }),
      );
    return response.blob();
  },
  resources: () =>
    arenaRequest<ItemsResponse<ResourceEntry>>(
      "/platform/resources",
      {},
      { signedIn: false },
    ),
  managedResources: async () =>
    items(await json<ItemsResponse<ManagedResource>>("/resources/manage")),
  addResource: (request: ResourceWriteRequest) =>
    json<ManagedResource>("/resources", "POST", request),
  editResource: (id: string, request: ResourceWriteRequest) =>
    json<ManagedResource>(
      `/resources/${encodeURIComponent(id)}`,
      "PUT",
      request,
    ),
  setResourceStatus: (id: string, status: "accepted" | "archived") =>
    json<ManagedResource>(`/resources/${encodeURIComponent(id)}`, "PATCH", {
      status,
    }),
  suggestResource: (request: ResourceSuggestionRequest) =>
    json<ResourceSuggestion>("/resources/suggestions", "POST", request),
  resourceSuggestions: async (mine = true) =>
    items(
      await json<ItemsResponse<ResourceSuggestion> | ResourceSuggestion[]>(
        `/resources/suggestions?mine=${mine}`,
      ),
    ),
  reviewResource: (
    id: string,
    decision: "accepted" | "rejected",
    note: string,
  ) =>
    json<ResourceSuggestion>(
      `/resources/suggestions/${encodeURIComponent(id)}`,
      "PATCH",
      { decision, note },
    ),
  support: () =>
    arenaRequest<FundingSummary>("/platform/support", {}, { signedIn: false }),
  updateBudget: (request: BudgetUpdate) =>
    json<FundingSummary>("/support/budget", "PUT", request),
  pledge: (request: FundingPledgeRequest) =>
    json<FundingPledge>("/support/pledges", "POST", request),
};
