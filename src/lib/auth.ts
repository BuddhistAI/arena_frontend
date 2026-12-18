// Centralized auth token management
import i18n from "i18next";

let getAccessTokenSilently: (() => Promise<string>) | null = null;

/**
 * Sets the auth token getter function that all API modules will use
 * This should be called once from AuthWrapper when the user is authenticated
 */
export const setAuthTokenGetter = (tokenGetter: (() => Promise<string>) | null) => {
  getAccessTokenSilently = tokenGetter;
};

/**
 * Gets auth headers including the authorization token if available
 * @param contentType - Content type: "json" (default), "multipart", or "none"
 * @param includeAuth - Whether to include auth headers (default: true)
 * @returns Headers object with Content-Type (if specified) and Authorization if authenticated
 */
export const getAuthHeaders = async (
  contentType: "json" | "multipart" | "none" = "json",
  includeAuth = true
): Promise<Record<string, string>> => {
  const headers: Record<string, string> = {};

  // Only set Content-Type for JSON requests, FormData will set it automatically for multipart
  if (contentType === "json") {
    headers["Content-Type"] = "application/json";
  }
  if (includeAuth) {
    let token = localStorage.getItem("access_token");
    if (getAccessTokenSilently) {
      try {
        token = await getAccessTokenSilently();
        if (token) {
          localStorage.setItem("access_token", token);
          localStorage.setItem("auth_token", token);
        }
      } catch {
        localStorage.removeItem("access_token");
        localStorage.removeItem("auth_token");
        throw new Error(i18n.t("pages.errors.sessionExpired"));
      }
    }
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

/**
 * Gets the access token directly (for special cases where headers aren't needed)
 * @returns The access token string or null if not available
 */
export const getAccessToken = async (): Promise<string | null> => {
  if (getAccessTokenSilently) {
    try {
      return await getAccessTokenSilently();
    } catch (error) {
      console.error("Error getting access token:", error);
      return null;
    }
  }
  return null;
};
