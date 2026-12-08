// One request helper and one error class for every Arena API module.
import { getAuthHeaders } from "../lib/auth";

export const API_BASE_URL =
  import.meta.env.VITE_SERVER_URL || "https://eval-api.pecha.tools";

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
    detailMessage(body.detail) || `Request failed (status ${response.status})`,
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
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: signedIn ? await getAuthHeaders() : {},
    });
  } catch {
    throw new Error("Could not reach the server");
  }
  if (!response.ok) throw await requestError(response);
  return (response.status === 204 ? undefined : await response.json()) as T;
};
