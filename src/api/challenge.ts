import type {
  Challenge,
  Category,
  UserSubmission,
  SubmissionRequest,
  SubmissionCreatedResponse,
  SubmissionResponse,
  SubmissionDetailView,
  LeaderboardFilter,
  RankedLeaderboard,
  ChallengeCreateRequest,
  ChallengeUpdateRequest,
  CategoryCreateRequest,
  ApiResponse,
  Scorer,
  ChallengeDataError,
} from "../types/challenge";
import { getAuthHeaders, setAuthTokenGetter } from "../lib/auth";
import i18n from "i18next";

// API Base URL
import { API_BASE_URL } from "./base";

// An absolute URL for a path the API returns relative to its root.
export const apiUrl = (path: string) => `${API_BASE_URL}${path}`;

// A failed create: `message` is the summary, `errors` lists each problem
// in the uploaded data when the backend reports them (422).
export class ChallengeCreateError extends Error {
  errors: ChallengeDataError[];

  constructor(message: string, errors: ChallengeDataError[] = []) {
    super(message);
    this.name = "ChallengeCreateError";
    this.errors = errors;
  }
}

// A refused Submission: `message` is the summary, `errors` lists each
// problem in the form or Predictions File when the backend reports them (422).
export class SubmissionCreateError extends Error {
  errors: ChallengeDataError[];

  constructor(message: string, errors: ChallengeDataError[] = []) {
    super(message);
    this.name = "SubmissionCreateError";
    this.errors = errors;
  }
}

// What a refused Submission read means. "notFound" (404: it does not exist,
// or the viewer may not see it) and "deleted" (410) are answers to show;
// "failed" is anything else, worth retrying.
export type SubmissionReadOutcome = "notFound" | "deleted" | "failed";

const READ_OUTCOMES: Partial<Record<number, SubmissionReadOutcome>> = {
  404: "notFound",
  410: "deleted",
};

const READ_MESSAGE_KEYS: Record<SubmissionReadOutcome, string> = {
  notFound: "submissionDetail.notFound",
  deleted: "submissionDetail.deleted",
  failed: "pages.errors.submissionLoadFailed",
};

// A Submission that could not be read, with what its status means.
export class SubmissionReadError extends Error {
  status: number;
  outcome: SubmissionReadOutcome;

  constructor(status: number) {
    const outcome = READ_OUTCOMES[status] ?? "failed";
    super(i18n.t("pages.errors.withStatus", { message: i18n.t(READ_MESSAGE_KEYS[outcome]), status }));
    this.name = "SubmissionReadError";
    this.status = status;
    this.outcome = outcome;
  }
}

// The participant used today's Submissions to this Challenge (429);
// `resetAt` is when they can submit again (the next 00:00 UTC).
export class SubmissionLimitError extends Error {
  resetAt: Date;

  constructor(message: string, resetAt: Date) {
    super(message);
    this.name = "SubmissionLimitError";
    this.resetAt = resetAt;
  }
}

const submissionLimitError = async (
  response: Response
): Promise<SubmissionLimitError> => {
  const body = (await response.json().catch(() => ({}))) as {
    detail?: unknown;
    reset_at?: unknown;
  };
  const message =
    typeof body.detail === "string"
      ? body.detail
      : i18n.t("pages.errors.dailyLimit");
  return new SubmissionLimitError(message, new Date(String(body.reset_at)));
};

interface ValidationFailure {
  message: string;
  errors: ChallengeDataError[];
}

const parseValidationFailure = async (
  response: Response,
  fallback: string
): Promise<ValidationFailure> => {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { message: fallback, errors: [] };
  }
  const data = body as { detail?: unknown; errors?: unknown };

  // Our validators: {"detail": "...", "errors": [{field, message, line, id}]}
  if (Array.isArray(data.errors)) {
    return {
      message: typeof data.detail === "string" ? data.detail : fallback,
      errors: data.errors as ChallengeDataError[],
    };
  }
  // FastAPI's own validation: {"detail": [{loc, msg}]}
  if (Array.isArray(data.detail)) {
    const errors = (data.detail as { loc?: unknown[]; msg?: string }[]).map(
      (item) => ({
        field: String(item.loc?.[item.loc.length - 1] ?? "request"),
        message: item.msg ?? i18n.t("pages.errors.invalidValue"),
      })
    );
    return { message: i18n.t("pages.errors.invalidFields"), errors };
  }
  if (typeof data.detail === "string") {
    return { message: data.detail, errors: [] };
  }
  return { message: fallback, errors: [] };
};

const challengeCreateError = async (
  response: Response
): Promise<ChallengeCreateError> => {
  const { message, errors } = await parseValidationFailure(
    response,
    i18n.t("pages.errors.createChallengeStatus", { status: response.status })
  );
  return new ChallengeCreateError(message, errors);
};

// Export the centralized auth token setter for backward compatibility
export { setAuthTokenGetter };

// API functions
export const challengeApi = {
  // Get all challenges
  getChallenges: async (): Promise<ApiResponse<Challenge[]>> => {
    try {
      const response = await fetch(`${API_BASE_URL}/challenges/list`, {
        headers: {
          accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(i18n.t("pages.errors.httpStatus", { status: response.status }));
      }

      const data: Challenge[] = await response.json();

      return {
        data,
        message: "Challenges fetched successfully",
        success: true,
      };
    } catch (error) {
      console.error("Error fetching challenges:", error);
      throw new Error(
        error instanceof Error ? error.message : i18n.t("pages.errors.fetchChallenges")
      );
    }
  },

  // Get challenge by ID
  getChallengeById: async (
    id: string
  ): Promise<ApiResponse<Challenge | null>> => {
    try {
      // First get all challenges, then find the specific one
      // (assuming there's no direct endpoint for single challenge)
      const response = await fetch(`${API_BASE_URL}/challenges/list`, {
        headers: {
          accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(i18n.t("pages.errors.httpStatus", { status: response.status }));
      }

      const challenges: Challenge[] = await response.json();
      const challenge = challenges.find((c) => c.id === id);

      return {
        data: challenge || null,
        message: challenge ? "Challenge found" : "Challenge not found",
        success: !!challenge,
      };
    } catch (error) {
      console.error("Error fetching challenge:", error);
      return {
        data: null,
        message: "Failed to fetch challenge",
        success: false,
      };
    }
  },

  // Get current user's submissions
  getUserSubmissions: async (): Promise<ApiResponse<UserSubmission[]>> => {
    try {
      const headers = await getAuthHeaders();

      const response = await fetch(`${API_BASE_URL}/submissions/my`, {
        method: "GET",
        headers,
      });

      if (!response.ok) {
        throw new Error(i18n.t("pages.errors.httpStatus", { status: response.status }));
      }

      const submissions: UserSubmission[] = await response.json();

      return {
        data: submissions,
        message: "User submissions fetched successfully",
        success: true,
      };
    } catch (error) {
      console.error("Error fetching user submissions:", error);
      throw new Error(
        error instanceof Error
          ? error.message
          : i18n.t("pages.errors.fetchUserSubmissions")
      );
    }
  },

  // One page of a Challenge's Leaderboard, ranked on the server.
  getRankedLeaderboard: async (
    challengeId: string,
    page: number = 1,
    filter: LeaderboardFilter = {},
    limit: number = 25
  ): Promise<RankedLeaderboard> => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filter.type) params.set("type", filter.type);
    if (filter.q?.trim()) params.set("q", filter.q.trim());
    const response = await fetch(
      `${API_BASE_URL}/challenges/${challengeId}/leaderboard?${params}`,
      { headers: { accept: "application/json" } }
    );
    if (!response.ok) {
      throw new Error(
        response.status === 404
          ? i18n.t("pages.errors.challengeNotFound")
          : i18n.t("pages.errors.httpStatus", { status: response.status })
      );
    }
    return response.json();
  },

  // Submit to a challenge; resolves once accepted (202, pending)
  submitToChallenge: async (
    submission: SubmissionRequest
  ): Promise<ApiResponse<SubmissionCreatedResponse>> => {
    const formData = new FormData();
    formData.append("challenge_id", submission.challenge_id);
    formData.append("type", submission.type);
    formData.append("name", submission.name);
    formData.append("description", submission.description);
    const optionalFields = {
      model_link: submission.model_link,
      execution_model: submission.execution_model,
      recommended_model: submission.recommended_model,
      preferred_model: submission.preferred_model,
      license: submission.license,
      prompt_text: submission.prompt_text,
    };
    for (const [field, value] of Object.entries(optionalFields)) {
      if (value) {
        formData.append(field, value);
      }
    }
    if (submission.prompt_file) {
      formData.append("prompt_file", submission.prompt_file);
    }
    if (submission.skill_file) {
      formData.append("skill_file", submission.skill_file);
    }
    formData.append("predictions_file", submission.predictions_file);

    // Get headers without Content-Type (let browser set it for FormData)
    const headers = await getAuthHeaders("none");

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/submissions/create-submission`, {
        method: "POST",
        headers,
        body: formData,
      });
    } catch (error) {
      console.error("Error submitting to challenge:", error);
      throw new Error(i18n.t("pages.errors.submitUnreachable"));
    }

    if (response.status === 429) {
      throw await submissionLimitError(response);
    }
    if (!response.ok) {
      const { message, errors } = await parseValidationFailure(
        response,
        i18n.t("pages.errors.submitStatus", { status: response.status })
      );
      throw new SubmissionCreateError(message, errors);
    }

    const created: SubmissionCreatedResponse = await response.json();
    return {
      data: created,
      message: created.message,
      success: true,
    };
  },

  // Get all categories
  getCategories: async (): Promise<ApiResponse<Category[]>> => {
    try {
      const headers = await getAuthHeaders();

      const response = await fetch(`${API_BASE_URL}/categories`, {
        method: "GET",
        headers,
      });

      if (!response.ok) {
        throw new Error(i18n.t("pages.errors.httpStatus", { status: response.status }));
      }

      const categories: Category[] = await response.json();

      return {
        data: categories,
        message: "Categories fetched successfully",
        success: true,
      };
    } catch (error) {
      console.error("Error fetching categories:", error);
      throw new Error(
        error instanceof Error ? error.message : i18n.t("pages.errors.fetchCategories")
      );
    }
  },

  // Create new category
  createCategory: async (
    categoryData: CategoryCreateRequest
  ): Promise<ApiResponse<Category>> => {
    try {
      const headers = await getAuthHeaders();

      const response = await fetch(`${API_BASE_URL}/categories/create`, {
        method: "POST",
        headers,
        body: JSON.stringify(categoryData),
      });

      if (!response.ok) {
        // Try to parse error response body for detailed error message
        let errorMessage = i18n.t("pages.errors.httpStatus", { status: response.status });
        try {
          const errorData = await response.json();
          if (errorData.detail && typeof errorData.detail === 'string') {
            errorMessage = errorData.detail;
          } else if (errorData.message && typeof errorData.message === 'string') {
            errorMessage = errorData.message;
          }
        } catch (parseError) {
          // If parsing fails, keep the generic error message
          console.warn("Failed to parse error response:", parseError);
        }
        throw new Error(errorMessage);
      }

      const newCategory: Category = await response.json();

      return {
        data: newCategory,
        message: "Category created successfully",
        success: true,
      };
    } catch (error) {
      console.error("Error creating category:", error);
      throw new Error(
        error instanceof Error ? error.message : i18n.t("pages.errors.createCategory")
      );
    }
  },

  // List the Scorers a Challenge can be locked to
  getScorers: async (): Promise<Scorer[]> => {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE_URL}/scorers`, { headers });
    if (!response.ok) {
      throw new Error(i18n.t("pages.errors.scorersStatus", { status: response.status }));
    }
    return response.json();
  },

  // Preferred Model ids already used on Submissions, sorted
  getPreferredModels: async (): Promise<string[]> => {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE_URL}/submissions/preferred-models`, { headers });
    if (!response.ok) {
      throw new Error(i18n.t("pages.errors.preferredModelsStatus", { status: response.status }));
    }
    return response.json();
  },

  // Create new challenge
  createChallenge: async (
    challengeData: ChallengeCreateRequest
  ): Promise<ApiResponse<Challenge>> => {
    const formData = new FormData();
    formData.append("title", challengeData.title);
    formData.append("category_id", challengeData.category_id);
    formData.append("image_uri", challengeData.image_uri);
    formData.append("description", challengeData.description);
    formData.append("status", challengeData.status);
    formData.append("scorer_name", challengeData.scorer_name);
    formData.append("scorer_params", JSON.stringify(challengeData.scorer_params));
    formData.append("inputs_file", challengeData.inputs_file);
    formData.append("ground_truth_file", challengeData.ground_truth_file);
    if (challengeData.media_archive_file) {
      formData.append("media_archive_file", challengeData.media_archive_file);
    }

    // Get headers without Content-Type (let browser set it for FormData)
    const headers = await getAuthHeaders("none");

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/challenges/create`, {
        method: "POST",
        headers,
        body: formData,
      });
    } catch (error) {
      console.error("Error creating challenge:", error);
      throw new Error(i18n.t("pages.errors.createChallengeUnreachable"));
    }

    if (!response.ok) {
      throw await challengeCreateError(response);
    }

    const newChallenge: Challenge = await response.json();
    return {
      data: newChallenge,
      message: "Challenge created successfully",
      success: true,
    };
  },

  // Get all submissions
  getAllSubmissions: async (): Promise<ApiResponse<SubmissionResponse[]>> => {
    try {
      const headers = await getAuthHeaders();

      const response = await fetch(`${API_BASE_URL}/submissions`, {
        method: "GET",
        headers,
      });

      if (!response.ok) {
        throw new Error(i18n.t("pages.errors.httpStatus", { status: response.status }));
      }

      const submissions = await response.json();

      return {
        data: submissions,
        message: "Submissions fetched successfully",
        success: true,
      };
    } catch (error) {
      console.error("Error fetching submissions:", error);
      throw new Error(
        error instanceof Error ? error.message : i18n.t("pages.errors.fetchSubmissions")
      );
    }
  },

  // Get my submissions
  getMySubmissions: async (): Promise<ApiResponse<SubmissionResponse[]>> => {
    try {
      const headers = await getAuthHeaders();

      const response = await fetch(`${API_BASE_URL}/submissions/my`, {
        method: "GET",
        headers,
      });

      if (!response.ok) {
        throw new Error(i18n.t("pages.errors.httpStatus", { status: response.status }));
      }

      const submissions = await response.json();

      return {
        data: submissions,
        message: "My submissions fetched successfully",
        success: true,
      };
    } catch (error) {
      console.error("Error fetching my submissions:", error);
      throw new Error(
        error instanceof Error
          ? error.message
          : i18n.t("pages.errors.fetchMySubmissions")
      );
    }
  },

  // Everything public about one Submission, for its detail page. Signed in,
  // the submitter and admins also get it while unscored or failed.
  getSubmissionDetail: async (
    submissionId: string
  ): Promise<SubmissionDetailView> => {
    const headers = await getAuthHeaders("none");
    const response = await fetch(`${API_BASE_URL}/submissions/${submissionId}`, {
      headers,
    });
    if (!response.ok) {
      throw new SubmissionReadError(response.status);
    }
    return response.json();
  },

  // Delete submission by ID
  deleteSubmission: async (
    submissionId: string
  ): Promise<ApiResponse<boolean>> => {
    try {
      const headers = await getAuthHeaders();

      const response = await fetch(
        `${API_BASE_URL}/submissions/${submissionId}`,
        {
          method: "DELETE",
          headers,
        }
      );

      if (!response.ok) {
        throw new Error(i18n.t("pages.errors.httpStatus", { status: response.status }));
      }

      return {
        data: true,
        message: "Submission deleted successfully",
        success: true,
      };
    } catch (error) {
      console.error("Error deleting submission:", error);
      throw new Error(
        error instanceof Error ? error.message : i18n.t("pages.errors.deleteSubmission")
      );
    }
  },

  // Every Submission to one Challenge, for the admin sync view
  getChallengeSubmissions: async (
    challengeId: string
  ): Promise<ApiResponse<UserSubmission[]>> => {
    const headers = await getAuthHeaders();
    const query = new URLSearchParams({ challenge_id: challengeId });
    const response = await fetch(`${API_BASE_URL}/submissions?${query}`, {
      headers,
    });
    if (!response.ok) {
      throw new Error(i18n.t("pages.errors.fetchSubmissionsStatus", { status: response.status }));
    }
    const submissions: UserSubmission[] = await response.json();
    return {
      data: submissions,
      message: "Challenge submissions fetched successfully",
      success: true,
    };
  },

  // Resync a Submission's repo folder (admin only); answers it `pending`
  resyncSubmission: async (
    submissionId: string
  ): Promise<ApiResponse<UserSubmission>> => {
    const headers = await getAuthHeaders();
    const response = await fetch(
      `${API_BASE_URL}/submissions/${submissionId}/resync`,
      { method: "POST", headers }
    );
    if (!response.ok) {
      const { message } = await parseValidationFailure(
        response,
        i18n.t("pages.errors.resyncStatus", { status: response.status })
      );
      throw new Error(message);
    }
    const submission: UserSubmission = await response.json();
    return { data: submission, message: "Resync queued", success: true };
  },

  // Update challenge
  updateChallenge: async (
    challengeId: string,
    updateData: ChallengeUpdateRequest
  ): Promise<ApiResponse<Challenge>> => {
    try {
      const headers = await getAuthHeaders("multipart");

      // Create FormData for multipart upload
      const formData = new FormData();

      // Only append fields that are provided
      if (updateData.title !== undefined) {
        formData.append("title", updateData.title);
      }
      if (updateData.category_id !== undefined) {
        formData.append("category_id", updateData.category_id);
      }
      if (updateData.image_uri !== undefined) {
        formData.append("image_uri", updateData.image_uri);
      }
      if (updateData.description !== undefined) {
        formData.append("description", updateData.description);
      }
      if (updateData.status !== undefined) {
        formData.append("status", updateData.status);
      }
      if (updateData.ground_truth_file) {
        formData.append("ground_truth_file", updateData.ground_truth_file);
      }

      const response = await fetch(
        `${API_BASE_URL}/challenges/update/${challengeId}`,
        {
          method: "PATCH",
          headers,
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error(i18n.t("pages.errors.httpStatus", { status: response.status }));
      }

      const updatedChallenge: Challenge = await response.json();

      return {
        data: updatedChallenge,
        message: "Challenge updated successfully",
        success: true,
      };
    } catch (error) {
      console.error("Error updating challenge:", error);
      throw new Error(
        error instanceof Error ? error.message : i18n.t("pages.errors.updateChallenge")
      );
    }
  },

  // Delete challenge
  deleteChallenge: async (
    challengeId: string
  ): Promise<ApiResponse<boolean>> => {
    try {
      const headers = await getAuthHeaders();

      const response = await fetch(
        `${API_BASE_URL}/challenges/remove/${challengeId}`,
        {
          method: "DELETE",
          headers,
        }
      );

      if (!response.ok) {
        throw new Error(i18n.t("pages.errors.httpStatus", { status: response.status }));
      }

      return {
        data: true,
        message: "Challenge deleted successfully",
        success: true,
      };
    } catch (error) {
      console.error("Error deleting challenge:", error);
      throw new Error(
        error instanceof Error ? error.message : i18n.t("pages.errors.deleteChallenge")
      );
    }
  },
};
