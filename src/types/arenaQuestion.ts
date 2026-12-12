// An Arena Challenge's Arena Questions (backend
// /arena/challenges/{id}/questions, admin only). Once an Arena Challenge
// has any, the server gives each new Battle one of them instead of the user
// typing the input text.
export interface ArenaQuestion {
  id: string;
  // 1, 2, 3… in the order added; a deleted question leaves a gap.
  number: number;
  text: string;
  added_at: string;
  // Battles given this question, Failed Battles aside, and how many of
  // those were voted on.
  battles: number;
  votes: number;
}

// The most questions one add may carry.
export const MAX_QUESTIONS_PER_ADD = 1000;
