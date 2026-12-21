import { ArenaRequestError } from "../api/arenaRequest";

/** The message for a community form that the server refused or could not
 *  get: the "too many" text for a limit, else "not sent, try again" (with the
 *  server's reason for a field it refused). */
export function sendError(error: unknown, t: (key: string) => string, notSent: string, tooMany: string) {
  if (error instanceof ArenaRequestError && error.status === 429) return new Error(t(tooMany));
  if (error instanceof ArenaRequestError && error.status === 422) return new Error(`${t(notSent)} ${error.message}`);
  return new Error(t(notSent));
}
