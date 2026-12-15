// The Arena Leaderboard of one Arena Challenge
// (GET /arena/challenges/{id}/leaderboard): its Arena Models with at least
// one Vote there, disabled ones included, highest Rating first.
export interface ArenaLeaderboardEntry {
  arena_model_id: string; // OpenRouter id
  display_name: string;
  configuration?: import("./platform").LeaderboardEntry;
  rating: number; // Elo, starts at 1000 and can fall below it
  vote_count: number;
}
