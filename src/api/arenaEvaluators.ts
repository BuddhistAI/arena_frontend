import type { ArenaEvaluator } from "../types/arenaEvaluator";
import { arenaRequest } from "./arenaRequest";

const evaluatorsPath = (arenaChallengeId: string) =>
  `/arena/challenges/${arenaChallengeId}/evaluators`;

// Every call is admin only. Refusals are ArenaRequestError with the
// backend's explanation: 404 means the Arena Challenge is unknown, no user
// has that username or email (they must sign in once first), or the user is
// not an evaluator; 409 that they are one already, or the Arena Challenge is
// Closed.
export const arenaEvaluatorsApi = {
  list: (arenaChallengeId: string): Promise<ArenaEvaluator[]> =>
    arenaRequest(evaluatorsPath(arenaChallengeId)),

  // By username or email, case ignored.
  add: (arenaChallengeId: string, user: string): Promise<ArenaEvaluator> =>
    arenaRequest(evaluatorsPath(arenaChallengeId), {
      method: "POST",
      body: JSON.stringify({ user }),
    }),

  // Their Votes and the Ratings they moved stay.
  remove: (arenaChallengeId: string, userId: string): Promise<void> =>
    arenaRequest(`${evaluatorsPath(arenaChallengeId)}/${encodeURIComponent(userId)}`, {
      method: "DELETE",
    }),
};
