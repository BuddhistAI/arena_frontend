// One request helper and one error class for every Arena API module.
import { getAuthHeaders } from "../lib/auth";
import i18n from "i18next";

import { API_BASE_URL } from "./base";
export { API_BASE_URL } from "./base";

// A refused Arena request: `status` is the HTTP status, `message` the
// backend's detail and `body` the whole JSON error body, for errors that
// carry more than a detail (a Battle start's 409 `battle_id`, 429 `limit`,
// `used` and `resets_at`).
export class ArenaRequestError extends Error {
  status: number;
  body: Record<string, unknown>;

  constructor(status: number, message: string, body: Record<string, unknown> = {}) {
    super(message);
    this.name = "ArenaRequestError";
    this.status = status;
    this.body = body;
  }
}

// FastAPI's detail is a string, or for 422 a list of {loc, msg}.
const detailMessage = (detail: unknown): string | undefined => {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item: { loc?: unknown[]; msg?: string }) => {
        const field = item.loc?.[item.loc.length - 1];
        return field ? `${String(field)}: ${item.msg}` : item.msg;
      })
      .join("; ");
  }
  return undefined;
};

const requestError = async (response: Response) => {
  let body: Record<string, unknown> = {};
  try {
    body = (await response.json()) ?? {};
  } catch {
    // Not JSON: fall back to the status.
  }
  return new ArenaRequestError(
    response.status,
    detailMessage(body.detail) || i18n.t("pages.errors.requestStatus", { status: response.status }),
    body
  );
};

// `path` is from the API root, e.g. "/arena/battles". Sends the user's token
// unless `signedIn` is false (public reads). A 204 answers undefined.
export const arenaRequest = async <T>(
  path: string,
  init: RequestInit = {},
  { signedIn = true }: { signedIn?: boolean } = {}
): Promise<T> => {
  let response: Response;
  const isMultipart = init.body instanceof FormData;
  const headers = new Headers(await getAuthHeaders(isMultipart ? "multipart" : init.body ? "json" : "none", signedIn));
  new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
    });
  } catch (error) {
    if (error && typeof error === "object" && "name" in error && error.name === "AbortError") throw error;
    throw new Error(i18n.t("pages.errors.unreachable"));
  }
  if (!response.ok) throw await requestError(response);
  return (response.status === 204 ? undefined : await response.json()) as T;
};
