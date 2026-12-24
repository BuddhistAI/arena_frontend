// Synthetic data used exclusively by automated tests, never bundled as rankings.
import type { Evaluation, EvaluationResultSummary, PlatformLeaderboard, PlatformOptions } from "../types/platform";
import type { Paper } from "../types/papers";
export const optionsFixture: PlatformOptions = {
  tasks: [{ id: "translation", label: "Translation" }, { id: "question_answer", label: "Buddhist Knowledge" }],
  languages: [{ code: "bo", label: "Tibetan" }, { code: "en", label: "English" }],
  tags: ["Madhyamaka", "Theravāda"],
  methods: [{ id: "human", label: "Human grading" }, { id: "ai", label: "AI grading" }, { id: "script", label: "Rule-based grading" }],
};
export const evaluationFixture: Evaluation = {
  id: "test-evaluation", name: "Translation test evaluation", description: "Synthetic integration fixture",
  task: "translation", input_language: "bo", output_language: "en", tags: ["Madhyamaka"],
  methods: ["human", "ai", "script"], participant_access: "public", result_visibility: "public", status: "published",
  arena_id: "test-arena", benchmark_id: "test-benchmark", can_manage: false, can_participate: true, can_view_results: true,
  question_count: 20, battle_count: 40, dataset_case_count: 20, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-02T00:00:00Z",
  top_performing: { name: "Test model Alpha", model_id: "test/alpha", score: 1120, metric_label: "Elo rating", method: "human", sample_count: 40, avg_cost_usd: 0.02, skill_name: "Test translation skill", download_url: null },
  best_value: { name: "Test model Beta", model_id: "test/beta", score: 1100, metric_label: "Elo rating", method: "human", sample_count: 40, avg_cost_usd: 0.003, skill_name: null, download_url: null },
  recommendation_note: "Lowest measured mean cost within the eligible quality range.",
};
export const leaderboardFixture: PlatformLeaderboard = {
  evaluation_id: evaluationFixture.id, method: "human", metric_label: "Elo rating", higher_is_better: true, total_votes: 60,
  updated_at: "2026-01-02T00:00:00Z", description: "Synthetic measured values for integration tests.",
  rows: [
    { rank: 1, model_id: "test/alpha", name: "Test model Alpha", score: 1120, sample_count: 40, win_rate: 0.6, avg_cost_usd: 0.02, skill_name: "Test translation skill", download_url: null, submission_id: null },
    { rank: 2, model_id: "test/beta", name: "Test model Beta", score: 1100, sample_count: 40, win_rate: 0.55, avg_cost_usd: 0.003, skill_name: null, download_url: null, submission_id: null },
    { rank: 3, model_id: "test/gamma", name: "Test model Gamma", score: 1000, sample_count: 40, win_rate: 0.5, avg_cost_usd: null, skill_name: null, download_url: null, submission_id: null },
  ],
};

export const completedAiResultFixture: EvaluationResultSummary = {
  method: "ai", status: "completed", evaluated_at: "2026-12-14T22:30:00Z",
  date_kind: "completed", has_results: true, entry_count: 15, case_count: 50,
  comparison_count: 400, completed_count: 400, total_count: 400,
};

export const ongoingHumanResultFixture: EvaluationResultSummary = {
  method: "human", status: "in_progress", evaluated_at: "2026-12-16T10:00:00Z",
  date_kind: "last_vote", has_results: true, entry_count: 2, case_count: 20,
  comparison_count: 1, completed_count: 1, total_count: null,
};

// Reproduces the navigation ordering that used to hide completed AI studies:
// an unranked human evaluation arrives before two completed AI evaluations.
export const unrankedHumanEvaluationFixture: Evaluation = {
  ...evaluationFixture,
  id: "test-human-knowledge",
  name: "Human knowledge practice",
  task: "question_answer",
  input_language: "en",
  output_language: "en",
  methods: ["human"],
  arena_id: "test-human-arena",
  benchmark_id: null,
  battle_count: 0,
  top_performing: null,
  best_value: null,
  recommendation_note: null,
  result_summary: {
    ...ongoingHumanResultFixture, status: "not_started", evaluated_at: null,
    has_results: false, entry_count: 0, comparison_count: 0, completed_count: 0,
  },
};

export const blindAiEvaluationFixture: Evaluation = {
  ...unrankedHumanEvaluationFixture,
  id: "test-ai-blind",
  name: "Blind knowledge evaluation",
  methods: ["ai"],
  arena_id: "test-ai-blind-arena",
  question_count: 50,
  dataset_case_count: 50,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-30T00:00:00Z",
  result_summary: completedAiResultFixture,
  top_performing: { ...evaluationFixture.top_performing!, method: "ai" },
};

export const referenceAiEvaluationFixture: Evaluation = {
  ...blindAiEvaluationFixture,
  id: "test-ai-reference",
  reference_mode: "reference",
  name: "Knowledge evaluation with references",
  arena_id: "test-ai-reference-arena",
  result_summary: { ...completedAiResultFixture, evaluated_at: "2026-12-15T00:05:00Z" },
  top_performing: {
    ...evaluationFixture.best_value!,
    method: "ai",
    score: 1180,
  },
};

export const ongoingHumanEvaluationFixture: Evaluation = {
  ...evaluationFixture,
  id: "test-ongoing-human",
  name: "New human knowledge vote",
  task: "question_answer",
  input_language: "en",
  output_language: "en",
  methods: ["human"],
  benchmark_id: null,
  created_at: "2026-12-16T09:00:00Z",
  updated_at: "2026-12-16T10:00:00Z",
  battle_count: 1,
  result_summary: ongoingHumanResultFixture,
  top_performing: { ...evaluationFixture.top_performing!, sample_count: 1 },
  best_value: null,
};

export const completedFirstEvaluationsFixture: Evaluation[] = [
  ongoingHumanEvaluationFixture,
  unrankedHumanEvaluationFixture,
  blindAiEvaluationFixture,
  referenceAiEvaluationFixture,
];

const aiStudyRowsFixture = Array.from({ length: 15 }, (_, index) => (
  index < leaderboardFixture.rows.length ? leaderboardFixture.rows[index] : {
    ...leaderboardFixture.rows[2], rank: index + 1, model_id: `test/model-${index + 1}`,
    name: `Synthetic model ${index + 1}`, score: 1000 - index,
  }
));

export const overviewEvaluationsFixture: Evaluation[] = [
  unrankedHumanEvaluationFixture,
  blindAiEvaluationFixture,
  referenceAiEvaluationFixture,
];

export const overviewLeaderboardsFixture: Record<string, PlatformLeaderboard> = {
  [unrankedHumanEvaluationFixture.id]: {
    ...leaderboardFixture,
    evaluation_id: unrankedHumanEvaluationFixture.id,
    rows: [],
    total_votes: 0,
    updated_at: null,
    result_summary: unrankedHumanEvaluationFixture.result_summary,
  },
  [blindAiEvaluationFixture.id]: {
    ...leaderboardFixture,
    evaluation_id: blindAiEvaluationFixture.id,
    method: "ai",
    run_id: "test-blind-run",
    rows: aiStudyRowsFixture,
    result_summary: blindAiEvaluationFixture.result_summary,
    run_status: "completed",
    completed_pairs: 400,
    total_pairs: 400,
    total_votes: 400,
    dataset_version: 1,
  },
  [referenceAiEvaluationFixture.id]: {
    ...leaderboardFixture,
    evaluation_id: referenceAiEvaluationFixture.id,
    method: "ai",
    run_id: "test-reference-run",
    result_summary: referenceAiEvaluationFixture.result_summary,
    run_status: "completed",
    completed_pairs: 400,
    total_pairs: 400,
    total_votes: 400,
    dataset_version: 1,
    rows: [
      { ...leaderboardFixture.rows[1], rank: 1, score: 1180 },
      { ...leaderboardFixture.rows[0], rank: 2, score: 1100 },
      ...aiStudyRowsFixture.slice(2),
    ],
  },
};


// The catalogue embeds a bounded preview from the exact same method/run.
for (const item of [...overviewEvaluationsFixture, ongoingHumanEvaluationFixture]) {
  const board = overviewLeaderboardsFixture[item.id] ?? leaderboardFixture;
  if (item.top_performing) item.ranking_preview = {
    method: item.top_performing.method,
    metric_label: board.metric_label,
    higher_is_better: board.higher_is_better,
    run_id: board.run_id,
    rows: board.rows.slice(0, 3).map(({rank, model_id, name, score, skill_name}) => ({rank, model_id, name, score, skill_name})),
  };
}

/** A synthetic paper: private, with written answers, for people or an AI judge to grade. */
export const paperFixture = (changes: Partial<Paper> = {}): Paper => ({
  id: "test-paper", name: "Synthetic paper", description: "", kind: "written", task: "question_answer",
  input_language: "en", output_language: "en", access: "private", maker: null, license: null, version: 1,
  question_count: 10, has_key: false, answered_count: 0, practice_count: 0, owned: false, can_manage: Boolean(changes.owned), publisher: null,
  created_at: "2026-12-20T10:00:00Z", updated_at: "2026-12-20T10:00:00Z",
  grading: { human: true, ai: true, program: false, gemba: false, key_for_judge: false }, ...changes,
});
