/** One API origin for all features. Development never falls back to production. */
export const API_BASE_URL = (import.meta.env.VITE_SERVER_URL ||
  (import.meta.env.DEV ? "/api" : "https://eval-api.pecha.tools")).replace(/\/+$/, "");
