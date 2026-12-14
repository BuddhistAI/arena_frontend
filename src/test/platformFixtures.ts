// Synthetic data used exclusively by automated tests, never bundled as rankings.
import type { Evaluation, PlatformLeaderboard, PlatformOptions } from "../types/platform";
export const optionsFixture: PlatformOptions = {
  tasks: [{ id: "translation", label: "Translation" }, { id: "question_answer", label: "Questions & answers" }],
  languages: [{ code: "bo", label: "Tibetan" }, { code: "en", label: "English" }],
  tags: ["Madhyamaka", "Theravāda"],
  methods: [{ id: "human", label: "Human voting" }, { id: "ai", label: "AI voting" }, { id: "script", label: "Script scoring" }],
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
