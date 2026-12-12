import type { ArenaQuestion } from "../types/arenaQuestion";
import { arenaRequest } from "./arenaRequest";

const questionsPath = (arenaChallengeId: string) =>
  `/arena/challenges/${arenaChallengeId}/questions`;

// Every call is admin only. Refusals are ArenaRequestError with the
// backend's explanation: 400 an empty, too long or too many questions, 404
// an unknown Arena Challenge or question, 409 a Closed Arena Challenge or a
// question a Battle was given.
export const arenaQuestionsApi = {
  // By number, each with its Battles and Votes.
  list: (arenaChallengeId: string): Promise<ArenaQuestion[]> =>
    arenaRequest(questionsPath(arenaChallengeId)),

  // Appended after the last one, in the order given.
  add: (arenaChallengeId: string, texts: string[]): Promise<ArenaQuestion[]> =>
    arenaRequest(questionsPath(arenaChallengeId), {
      method: "POST",
      body: JSON.stringify({ texts }),
    }),

  // Translate every question without an English version (new or failed),
  // in the background; answers how many.
  translateMissing: (arenaChallengeId: string): Promise<{ translating: number }> =>
    arenaRequest(`${questionsPath(arenaChallengeId)}/translate`, { method: "POST" }),

  // An admin's correction of a question's English version.
  setEnglish: (arenaChallengeId: string, questionId: string, textEn: string): Promise<ArenaQuestion> =>
    arenaRequest(`${questionsPath(arenaChallengeId)}/${questionId}`, {
      method: "PATCH",
      body: JSON.stringify({ text_en: textEn }),
    }),

  // Only one no Battle has been given.
  remove: (arenaChallengeId: string, questionId: string): Promise<void> =>
    arenaRequest(`${questionsPath(arenaChallengeId)}/${questionId}`, { method: "DELETE" }),
};
