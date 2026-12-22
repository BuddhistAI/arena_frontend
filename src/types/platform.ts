import type { ReferenceMode } from "./contributions";
/** Public platform data. Recommendations always belong to one evaluation and method. */
export type EvaluationMethod = "human" | "ai" | "script";
/** Client-side filter only; API requests always use a concrete method. */
export type EvaluationMethodFilter = EvaluationMethod | "all";

/** Completion and dates of the actual results, separate from publication status. */
export interface EvaluationResultSummary {
  method: EvaluationMethod;
  status: "completed" | "in_progress" | "not_started" | "incomplete" | "failed" | "cancelled";
  evaluated_at: string | null;
  date_kind: "completed" | "last_vote" | "scored" | null;
  has_results: boolean;
  entry_count: number;
  case_count: number | null;
  minimum_votes_per_model?: number;
  least_votes?: number;
  comparison_count: number | null;
  completed_count: number | null;
  total_count: number | null;
}

/** One way of grading a test that has two: their results are never one number. */
export interface MethodResult {
  method: EvaluationMethod;
  result_summary: EvaluationResultSummary | null;
  /** The first of its ranking, once the ranking counts. */
  leader: string | null;
}

export interface TestPaper {
  id: string;
  name: string;
  version: number | null;
}

/** A task's or tag's name in each UI language, by language code
 * (en, bo, zh-Hans, zh-Hant). Any of them may be missing. */
export type TermNames = Partial<Record<string, string>>;

export type TermKind = "task" | "tag";

/** A task or tag's names and whether the viewer may change them. */
export interface TermInfo {
  names: TermNames;
  can_edit: boolean;
}

/** A task or tag just added, or the existing one its name belongs to. */
export interface Term extends TermInfo {
  kind: TermKind;
  key: string;
  existing: boolean;
}

/** One task or tag in the admins' list of names. */
export interface TermOverviewItem {
  kind: TermKind;
  key: string;
  names: TermNames;
  uses: number;
  /** One of the tags Studio always offers. */
  default: boolean;
  /** UI languages it has no name in. */
  missing: string[];
}

export interface PlatformOption {
  id: string;
  /** English; tasks the app knows are shown by their translated names. */
  label: string;
  /** Tasks only: one of the app's own tasks; absent from older servers. */
  built_in?: boolean;
  /** Tasks only: whether a visible evaluation has it; absent from older servers. */
  in_use?: boolean;
  /** Tasks the app has no translation of: their names. */
  names?: TermNames;
  can_edit?: boolean;
}

export interface LanguageOption {
  code: string;
  label: string;
}

export interface PlatformOptions {
  tasks: PlatformOption[];
  languages: LanguageOption[];
  tags: string[];
  /** Each tag's names; absent from older servers. */
  tag_terms?: Record<string, TermInfo>;
  methods: { id: EvaluationMethod; label: string }[];
}

export interface ConfigurationResult {
  configuration_id?: string;
  harness?: string;
  package_hash?: string | null;
  avg_tokens?: number;
  avg_latency_ms?: number;
}

export interface Recommendation extends ConfigurationResult {
  name: string;
  model_id: string;
  score: number;
  metric_label: string;
  method: EvaluationMethod;
  sample_count: number | null;
  avg_cost_usd: number | null;
  cost_sample_count?: number;
  skill_name: string | null;
  download_url: string | null;
  submission_id?: string | null;
  setup_url?: string | null;
  skill_download_available?: boolean;
}

export interface RankingPreview {
  method: EvaluationMethod;
  metric_label: string;
  higher_is_better: boolean;
  run_id?: string | null;
  rows: (ConfigurationResult & Pick<LeaderboardEntry, "rank" | "model_id" | "name" | "score" | "skill_name">)[];
}

/** Where an evaluation's questions come from, in the evaluation's own
 * language. Only filled-in fields are present. Voters see it; models never do. */
export interface SourceDetails {
  tradition?: string;
  monastery?: string;
  college?: string;
  textbook_tradition?: string;
  subject?: string;
  class_level?: string;
  texts_covered?: string;
  exam_type?: string;
  compiled_by?: string;
  year?: string;
  permission?: string;
  voter_notes?: string;
}

export const QUESTION_TYPES = ["definition", "explanation", "debate", "quotation", "comparison", "other"] as const;
export const DIFFICULTIES = ["easy", "medium", "hard"] as const;

/** One question's details. Voters see text_reference, topic and
 * question_type; difficulty and marks stay with the managers. */
export interface QuestionDetails {
  text_reference?: string;
  topic?: string;
  question_type?: (typeof QUESTION_TYPES)[number];
  difficulty?: (typeof DIFFICULTIES)[number];
  marks?: number;
}

export interface Evaluation {
  id: string;
  name: string;
  description: string | null;
  /** Absent from older servers; null when none were given. */
  source_details?: SourceDetails | null;
  /** The owner's public username; absent from older servers. */
  publisher?: string | null;
  task: string;
  /** The task's names, when the app has no translation of it. */
  task_names?: TermNames | null;
  input_language: string;
  output_language: string;
  tags: string[];
  /** Names of the tags that have any. */
  tag_names?: Record<string, TermNames>;
  methods: EvaluationMethod[];
  participant_access: "public" | "team";
  result_visibility: "public" | "team";
  status: "draft" | "published" | "archived";
  arena_id: string | null;
  benchmark_id: string | null;
  can_manage: boolean;
  can_participate: boolean;
  can_view_results: boolean;
  question_count: number;
  dataset_case_count?: number | null;
  dataset_version?: number | null;
  /** "reference" when the AI that grades sees the correct answers. */
  reference_mode?: ReferenceMode;
  /** The earlier version of this test; absent from older servers. */
  parent_id?: string | null;
  battle_count: number;
  created_at: string;
  updated_at: string;
  ranking_preview?: RankingPreview | null;
  top_performing: Recommendation | null;
  best_value: Recommendation | null;
  cost_note?: string | null;
  recommendation_note: string | null;
  result_summary?: EvaluationResultSummary | null;
  method_results?: MethodResult[] | null;
  shared_answers?: boolean;
  answers_ready?: boolean;
  paper?: TestPaper | null;
  /** Owner-only fields are omitted from public responses. */
  prompt?: string;
  model_ids?: string[];
  judge_model_ids?: string[];
  rubric?: string;
}

export interface EvaluationList {
  items: Evaluation[];
  total: number;
}

export interface EvaluationFilters {
  q?: string;
  input_language?: string;
  output_language?: string;
  tags?: string[];
  /** One task, or several (Transcription is ocr and transcription). */
  task?: string | string[];
  method?: EvaluationMethod;
  mine?: boolean;
  /** Only evaluations the signed-in person has voted in. */
  voted?: boolean;
  ranked_only?: boolean;
  /** Only evaluations without a ranking the viewer may see. */
  unranked_only?: boolean;
  /** List an evaluation once for each of its methods. */
  per_method?: boolean;
  /** An evaluation id to leave out of the items and the total. */
  exclude?: string;
  limit?: number;
  offset?: number;
}

export interface ScopeSelection {
  input_language: string;
  /** "same" is a UI selection, resolved to the input language before requests. */
  output_language: string;
  tags: string[];
}

export interface LeaderboardEntry extends ConfigurationResult {
  rank: number;
  model_id: string;
  name: string;
  score: number;
  sample_count: number | null;
  win_rate: number | null;
  avg_cost_usd: number | null;
  cost_sample_count?: number;
  skill_name: string | null;
  download_url: string | null;
  submission_id: string | null;
  setup_url?: string | null;
  skill_download_available?: boolean;
}

export interface PlatformLeaderboard {
  evaluation_id: string;
  method: EvaluationMethod;
  metric_label: string;
  higher_is_better: boolean;
  rows: LeaderboardEntry[];
  total_votes: number;
  updated_at: string | null;
  description: string;
  result_summary?: EvaluationResultSummary | null;
  candidate_cost_complete?: boolean | null;
  cost_note?: string | null;
  run_id?: string | null;
  run_status?: string | null;
  completed_pairs?: number | null;
  total_pairs?: number | null;
  dataset_version?: number | null;
  reference_mode?: ReferenceMode | null;
  /** The same in every run that grades the same answers. */
  answer_set_hash?: string | null;
  judge_model_ids?: string[];
  rubric_version?: string | null;
}
