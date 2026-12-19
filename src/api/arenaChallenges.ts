import type { ArenaChallenge } from "../types/arenaChallenge";
import { arenaRequest } from "./arenaRequest";

const send = <T>(path: string, init: RequestInit): Promise<T> =>
  arenaRequest(`/arena/challenges${path}`, init);

export const arenaChallengesApi = {
  // Live and Closed Arena Challenges, newest first. Public.
  list: (): Promise<ArenaChallenge[]> => send("", { method: "GET" }),
};
