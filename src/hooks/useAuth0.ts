import { useAuth0 as useAuth0SDK } from "@auth0/auth0-react";
import { useCallback } from "react";
import { setAuthTokenGetter } from "../lib/auth";

// Enhanced useAuth0 hook with additional utilities
export const useAuth0 = () => {
  const auth0Context = useAuth0SDK();
  const { loginWithRedirect: sdkLogin, logout: sdkLogout } = auth0Context;
  const loginWithRedirect = useCallback((options?: Parameters<typeof sdkLogin>[0]) => sdkLogin({
    ...options,
    appState: { returnTo: `${window.location.pathname}${window.location.search}`, ...options?.appState },
  }), [sdkLogin]);
  const logout = useCallback((options?: Parameters<typeof sdkLogout>[0]) => {
    setAuthTokenGetter(null);
    localStorage.removeItem("access_token");
    localStorage.removeItem("auth_token");
    return sdkLogout(options);
  }, [sdkLogout]);

  return {
    ...auth0Context,
    loginWithRedirect,
    logout,
    // Additional utility methods can be added here
    isFullyAuthenticated:
      auth0Context.isAuthenticated && !auth0Context.isLoading,
  };
};
