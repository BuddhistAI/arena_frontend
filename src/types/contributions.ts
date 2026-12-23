import type { ScholarBackground } from "./scholar";
import type { EvaluationResultSummary, MethodResult, QuestionDetails, SourceDetails, TermNames, TestPaper } from "./platform";

export type EvaluationMethod = "human" | "ai" | "script";
export type ParticipantAccess = "public" | "team";
export type ResultVisibility = "public" | "team";
export type ReferenceMode = "blind" | "reference";

// The scorer for script scoring and its settings. Blank or missing settings use
// the scorer's defaults.
export interface ScorerChoice {
  name: string;
  params: Record<string, unknown>;
}

export interface EvaluationDraft {
  configurations?: HumanConfiguration[] | null;
  name: string;
  description: string;
  /** Null clears them. */
  source_details?: SourceDetails | null;
  task: string;
  input_language: string;
  output_language: string;
  tags: string[];
  methods: EvaluationMethod[];
  participant_access: ParticipantAccess;
  result_visibility: ResultVisibility;
  reference_mode?: ReferenceMode;
  prompt?: string | null;
  skill_url?: string | null;
  model_ids: string[];
  judge_model_ids: string[];
  rubric?: string | null;
  scorer?: ScorerChoice | null;
  budget_usd?: number;
  /** The exam paper the test is made from: its questions, kind of work and languages are used. */
  paper_id?: string;
}

export interface ManagedEvaluation
  extends Omit<
    EvaluationDraft,
    "description" | "model_ids" | "judge_model_ids"
  > {
  /** The owner's public username; null when unknown. */
  publisher?: string | null;
  /** The task's names, when the app has no translation of it. */
  task_names?: TermNames | null;
  /** Names of the tags that have any. */
  tag_names?: Record<string, TermNames>;
  id: string;
  description: string | null;
  status: string;
  arena_id: string | null;
  benchmark_id: string | null;
  can_manage: boolean;
  can_participate: boolean;
  can_view_results: boolean;
  model_ids?: string[];
  judge_model_ids?: string[];
  created_at?: string;
  updated_at?: string;
  dataset_version?: number | null;
  dataset_case_count?: number | null;
  question_preview?: { count: number; input_chars: number; references: number; reference_chars: number };
  benchmark_dataset_version?: number | null;
  revision?: number;
  parent_id?: string | null;
  question_count: number;
  battle_count: number;
  result_summary?: EvaluationResultSummary | null;
  method_results?: MethodResult[] | null;
  /** People and an AI judge grade the same saved answers. */
  shared_answers?: boolean;
  /** Whether the AIs have answered every question of such a test. */
  answers_ready?: boolean;
  /** The paper it was made from, for those who may open the paper. */
  paper?: TestPaper | null;
}

export interface EvaluationMember {
  user_id: string;
  name?: string;
  username?: string;
  email?: string;
  role?: string;
  created_at?: string;
  /** An uploaded reviewer photo; never the Auth0 picture. */
  photo_url?: string | null;
  /** Whether the signed-in manager may add, replace or remove the photo. */
  can_change_photo?: boolean;
  /** The scholarly background they chose to share, or null. */
  background?: ScholarBackground | null;
}

export interface TestCaseContribution {
  id: string;
  evaluation_id: string;
  status: "pending" | "accepted" | "rejected";
  note?: string;
  text?: string;
  filename?: string;
  file_name?: string;
  case_count?: number;
  created_at: string;
  created_by?: string;
  reviewed_at?: string;
  review_note?: string;
  dataset_version?: number;
  cases?: { id: string; input: string; reference?: unknown; details?: QuestionDetails }[];
  download_url?: string;
}

export interface AiEvaluationRun {
  id: string;
  evaluation_id: string;
  status: string;
  budget_usd: number;
  spent_usd?: number;
  cost_usd?: number;
  cost_complete?: boolean;
  max_pairs?: number;
  completed_pairs?: number;
  total_pairs?: number;
  judge_model_ids?: string[];
  rubric?: string;
  error?: string | null;
  created_at: string;
  finished_at?: string | null;
  completed_at?: string | null;
  failed_pairs?: number;
  dataset_version?: number;
  rubric_version?: string;
  comparisons?: AiComparison[];
  details_withheld?: boolean;
  reference_mode?: ReferenceMode;
  source_run_id?: string | null;
  generate_all_answers?: boolean;
  answer_count?: number;
  visible_answer_count?: number;
  no_visible_answer_count?: number;
  expected_answers?: number;
  answer_set_hash?: string | null;
  pairing_protocol?: string;
}

export interface AiCandidateUsage {
  outcome?: "visible_answer" | "no_visible_answer";
  outcome_policy?: string;
  finish_reason?: string | null;
  reasoning_tokens?: number;
  generation_id?: string;
}

export interface AiComparison {
  id: string;
  sequence: number;
  input_id: string;
  input_text: string;
  model_a: string;
  model_b: string;
  output_a?: string | null;
  output_b?: string | null;
  usage_a?: AiCandidateUsage | null;
  usage_b?: AiCandidateUsage | null;
  judgements: {
    judge_model_id: string;
    order: ["a", "b"] | ["b", "a"];
    verdict: "a" | "b" | "draw" | "both_worst" | null;
    reason: string;
    created_at?: string;
  }[];
  result?: string | null;
  status: string;
  error?: string | null;
}

export interface DatasetVersion {
  version: number;
  case_count: number;
  created_at: string;
}

export interface AiRunRequest {
  budget_usd: number;
  max_pairs: number;
  judge_model_ids?: string[];
  rubric?: string;
  request_id?: string;
  reference_mode?: ReferenceMode;
  source_run_id?: string;
  generate_all_answers?: boolean;
}

export interface AiRunEstimate {
  unique_answers: number;
  cached_answers: number;
  total_pairs: number;
  estimated_candidate_cost_usd: number;
  estimated_judge_cost_usd: number;
  estimated_total_usd: number;
  /** What one token costs, by model id. */
  prices?: Record<string, { input: string; output: string }>;
  generation_settings?: { answer_max_characters?: number; judges?: { max_tokens?: number } };
}

export interface ReusableRun {
  id: string;
  evaluation_id: string;
  evaluation_name?: string;
  created_at: string;
  answer_count: number;
  expected_answers: number;
  total_pairs: number;
  generate_all_answers?: boolean;
  reference_mode: ReferenceMode;
}

export type ResourceCategory =
  | "projects"
  | "tools"
  | "datasets"
  | "guides"
  | "workflows";

export interface SharedWorkflow {
  task: string;
  input_language: string;
  output_language: string;
  model_ids: string[];
  prompt?: string | null;
  skill_urls: string[];
  steps: string[];
  evaluation_id?: string | null;
  notes?: string | null;
}

export interface WorkflowEvidence {
  evaluation_id: string;
  name: string;
  has_results: boolean;
  relationship: "author_supplied_link";
}

export interface ResourceEntry {
  id: string;
  name: string;
  category: ResourceCategory;
  description: string;
  source?: string;
  url?: string | null;
  languages: string[];
  tags: string[];
  contact?: string | null;
  license?: string | null;
  links?: { label: string; url: string }[];
  workflow?: SharedWorkflow | null;
  evidence?: WorkflowEvidence | null;
}

export interface ResourceSuggestionRequest {
  name: string;
  url?: string | null;
  category: ResourceCategory;
  description: string;
  languages: string[];
  tags: string[];
  contact?: string;
  license?: string;
  workflow?: SharedWorkflow | null;
}

/** An admin's entry. Without `links`, an edit keeps the links there are. */
export interface ResourceWriteRequest extends ResourceSuggestionRequest {
  links?: { label: string; url: string }[];
}

/** A listed or archived entry, as admins see it. */
export interface ManagedResource extends ResourceEntry {
  status: "pending" | "accepted" | "archived";
  updated_at?: string | null;
  updated_by?: string | null;
}

export interface ResourceSuggestion
  extends Omit<ResourceSuggestionRequest, "contact" | "license"> {
  id: string;
  status: "pending" | "accepted" | "rejected" | "archived";
  created_at?: string;
  review_note?: string;
  contact?: string | null;
  license?: string | null;
  links?: { label: string; url: string }[];
  evidence?: WorkflowEvidence | null;
}

export interface FundingPartner {
  name: string;
  role: string;
  monthly_commitment_usd: number | null;
  description?: string;
  url?: string;
}

export interface FundingSummary {
  partners: FundingPartner[];
  budget: {
    remaining_usd: number | null;
    spent_usd: number | null;
    reset_at: string | null;
    updated_at: string | null;
    source: string | null;
    status?: "unknown" | "reported" | "expired";
    note?: string;
  };
  funding_url: string | null;
  /** The card payment page; absent from older servers, null when card gifts are off. */
  donation_url?: string | null;
  /** Donors whose gift is confirmed and whose name is approved; names only. */
  supporters?: { name: string }[];
}

export interface BudgetUpdate {
  remaining_usd: number;
  spent_usd?: number;
  reset_at?: string;
  source: string;
}

export interface FundingPledgeRequest {
  amount_usd: number;
  frequency: "once" | "monthly";
  focus?: string;
  contact?: string;
  note?: string;
}

export interface FundingPledge extends FundingPledgeRequest {
  id: string;
  status: "recorded";
  created_at?: string;
}

export interface ItemsResponse<T> {
  items: T[];
  total?: number;
}

export interface HumanConfiguration {
  prompt?: string;
  name: string;
  model_id: string;
  package_id: string | null;
  harness: string;
  temperature: number;
  max_tokens: number;
}

/** A named group of official skills, with its name in one or more UI languages. */
export interface SkillCollection {
  id: string;
  names: TermNames;
}

export interface PackageVersion {
  id: string;
  name: string;
  shared: boolean;
  /** Whether the signed-in user saved it, and so may delete it. */
  owned?: boolean;
  /** Uploaded by an admin in Administration, and listed first. */
  official?: boolean;
  /** The collection an official skill is in, if any. */
  collection?: SkillCollection | null;
  /** The public username of the person who saved it. */
  owner?: string | null;
  created_at?: string;
  digest: string;
  provenance: { commit_sha?: string };
  manifest: { path: string; role: string; size: number }[];
}

/** An official skill as Administration lists it. */
export interface OfficialPackage extends PackageVersion {
  /** How many evaluations and Arena Challenges use it. */
  used_in: number;
}

export interface OfficialUpload {
  created: OfficialPackage[];
  failed: { name: string; error: string }[];
}

// The step-3 model assistant (POST /platform/model-assistant). Every model it
// suggests comes from the server's suggestion engine, never from the chat.
export type ModelSuggestionTag = "top_rated" | "candidate" | "specialist" | "baseline" | "newcomer" | "judge";
export type ModelSuggestionReasonCode =
  | "similar_rank" | "language_rank" | "specialist" | "cheapest" | "newcomer" | "no_evidence" | "independent_judge";
export type EvidenceTier = "source" | "tradition" | "languages" | "input_language" | "none";

export interface ModelSuggestion {
  model_id: string;
  name: string;
  provider: string;
  tag: ModelSuggestionTag;
  // Shown through studioSetup.assistant.reasons.<code>, with params such as
  // rank, evaluations, samples, tier, language and released_at.
  reason: { code: ModelSuggestionReasonCode; params: Record<string, string | number | null> };
  prompt_price_per_million: string | null;
  completion_price_per_million: string | null;
}

export interface ModelSuggestions {
  contestants: ModelSuggestion[];
  judges: ModelSuggestion[]; // empty unless the evaluation uses AI grading
  evidence_tier: EvidenceTier;
}

export interface ModelAssistantContext {
  task: string;
  input_language: string;
  output_language: string;
  methods: ("human" | "ai" | "script")[];
  needs_tools: boolean;
  source_details: SourceDetails | null;
}

export interface ModelAssistantRequest {
  context: ModelAssistantContext;
  locale: "en" | "bo" | "zh-Hans" | "zh-Hant";
  messages: { role: "user" | "assistant"; text: string }[];
  // The chat's fixed "what matters most" step: the server suggests models
  // from it before the model writes its explanation.
  suggest?: { goal: "best" | "field" | "cheap"; budget_usd?: number };
}

export interface ModelAssistantReply {
  reply: string;
  choices: string[];
  suggestion: ModelSuggestions | null;
  source_details: SourceDetails | null; // what the chat filled in for step 4
}
