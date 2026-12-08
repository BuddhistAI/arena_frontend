// Admin Battle oversight (backend GET /arena/challenges/{id}/battles).
import type { BattleAdminView } from "../types/battle";
import { BattleRequestError } from "./battles";
import { getAuthHeaders } from "../lib/auth";

const API_BASE_URL =
  import.meta.env.VITE_SERVER_URL || "https://eval-api.pecha.tools";

export const battleOversightApi = {
  // Every Battle of the Arena Challenge, newest first (admin only: 403
  // otherwise, 404 for an unknown Arena Challenge).
  listForArenaChallenge: async (
    arenaChallengeId: string
  ): Promise<BattleAdminView[]> => {
    const response = await fetch(
      `${API_BASE_URL}/arena/challenges/${encodeURIComponent(arenaChallengeId)}/battles`,
      { headers: await getAuthHeaders() }
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = typeof body?.detail === "string" ? body.detail : undefined;
      throw new BattleRequestError(
        response.status,
        detail || `Request failed (status ${response.status})`,
        body ?? {}
      );
    }
    return body as BattleAdminView[];
  },
};
