// Arena Evaluators: the users who may start Battles in an Arena Challenge
// whose access is "evaluators" (backend /arena/challenges/{id}/evaluators).
export interface ArenaEvaluator {
  user_id: string;
  username: string;
  email: string;
  added_by: string;
  added_at: string;
  // Votes they have cast in this Arena Challenge.
  votes: number;
}
