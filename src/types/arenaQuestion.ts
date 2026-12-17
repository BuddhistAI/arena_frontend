// An Arena Challenge's Arena Questions (backend
// /arena/challenges/{id}/questions, admin only). Once an Arena Challenge
// has any, the server gives each new Battle one of them instead of the user
// typing the input text.
export interface ArenaQuestion {
  id: string;
  // 1, 2, 3… in the order added; a deleted question leaves a gap.
  number: number;
  // The question as uploaded (e.g. in Tibetan), shown to evaluators.
  text: string;
  // Its English translation, which the models are given instead; null until
  // translated (right after upload, in the background).
  text_en: string | null;
  // The Tibetan translation of a question uploaded in English, in a Studio
  // challenge; null otherwise.
  text_bo?: string | null;
  // The translation model's id, or "admin" once an admin edited the English.
  translated_by: string | null;
  // Why the last translation attempt failed.
  translation_error: string | null;
  added_at: string;
  // Battles given this question, Failed Battles aside, and how many of
  // those were voted on.
  battles: number;
  votes: number;
}

// The most questions one add may carry.
export const MAX_QUESTIONS_PER_ADD = 1000;

// Still being translated: no English yet, and no failure recorded.
export const isTranslating = (question: ArenaQuestion) =>
  question.text_en === null && !question.text_bo && question.translation_error === null;
