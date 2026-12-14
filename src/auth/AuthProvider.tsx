import React, { useState, useMemo, useCallback, useEffect, type ReactNode } from "react";
import { Auth0Provider, useAuth0 } from "@auth0/auth0-react";
import { setAuthTokenGetter } from "../lib/auth";
import { AuthContext } from "./auth-context";
import type { User } from "./types";
import { safeReturnPath } from "./returnPath";

interface AuthProviderProps {
  children: ReactNode;
}

// Inner provider that uses Auth0 hooks
const AuthContextProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const {
    isAuthenticated,
    isLoading,
    user,
    getAccessTokenSilently,
    loginWithRedirect,
    logout: auth0Logout,
    error,
  } = useAuth0();

  // Track if silent auth was attempted to prevent infinite loops
  const [silentAuthAttempted, setSilentAuthAttempted] = useState(false);

  // Set up API token getter when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      setAuthTokenGetter(getAccessTokenSilently);
    }
  }, [isAuthenticated, getAccessTokenSilently]);

  // Signed out (the Auth0 session ended, here or in another tab, without the
  // Sign out button): drop the copied token, or API calls would still go out
  // as the old user while the page shows the visitor signed out.
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setAuthTokenGetter(null);
      localStorage.removeItem("auth_token");
      localStorage.removeItem("access_token");
    }
  }, [isLoading, isAuthenticated]);


  const getToken = useCallback(async (): Promise<string | null> => {
    try {
      const token = await getAccessTokenSilently();
      if (token) {
        localStorage.setItem("auth_token", token);
        localStorage.setItem("access_token", token);
      }
      return token;
    } catch (error) {
      console.error("Error getting Auth0 token:", error);
      return null;
    }
  }, [getAccessTokenSilently]);

  const login = useCallback(async (options?: { force?: boolean }) => {
    try {
      // If this is a forced login (user clicked login button), skip silent auth
      if (options?.force) {
        setSilentAuthAttempted(true);
        return loginWithRedirect({
          appState: { returnTo: `${window.location.pathname}${window.location.search}` },
          authorizationParams: {
            redirect_uri: `${window.location.origin}/callback`,
          },
        });
      }

      // If silent auth was already attempted and failed, don't try again
      if (silentAuthAttempted) {
        return;
      }

      setSilentAuthAttempted(true);

      // Try silent authentication first
      await loginWithRedirect({
        authorizationParams: {
          redirect_uri: `${window.location.origin}/callback`,
          prompt: "none", // Silent auth
        },
      });
    } catch (error: unknown) {
      const authError = error as { error?: string };
      console.warn("Silent auth failed, user will need to login manually:", authError);
    }
  }, [loginWithRedirect, silentAuthAttempted]);

  const logout = useCallback(() => {
    setAuthTokenGetter(null);
    // Clear stored tokens
    localStorage.removeItem("auth_token");
    localStorage.removeItem("access_token");
    
    // Reset silent auth state
    setSilentAuthAttempted(false);
    
    auth0Logout({
      logoutParams: { returnTo: window.location.origin },
    });
  }, [auth0Logout]);

  // Function to force login (for explicit user action)
  const forceLogin = useCallback(() => {
    login({ force: true });
  }, [login]);

  // The Auth0 SDK checks its session. Public pages never initiate a login.

  const contextValue = useMemo(() => {
    const currentUser: User | null = user
      ? {
          id: user.sub || "",
          email: user.email || "",
          name: user.name,
          picture: user.picture,
        }
      : null;

    return {
      isAuthenticated,
      isLoading,
      currentUser,
      login: forceLogin, // Expose forceLogin as the main login function for components
      logout,
      getToken,
      error: error?.message || null,
    };
  }, [isAuthenticated, isLoading, user, forceLogin, logout, getToken, error]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Main provider that wraps everything
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const redirectUri = import.meta.env.VITE_AUTH0_REDIRECT_URI || `${window.location.origin}/callback`;

  return (
    <Auth0Provider
      domain={import.meta.env.VITE_AUTH0_DOMAIN}
      clientId={import.meta.env.VITE_AUTH0_CLIENT_ID}
      onRedirectCallback={(appState) => {
        sessionStorage.setItem("auth_return_to", safeReturnPath(appState?.returnTo));
        window.history.replaceState({}, document.title, "/callback");
      }}
      authorizationParams={{
        redirect_uri: redirectUri,
        scope: "openid profile email",
        audience: import.meta.env.VITE_AUTH0_AUDIENCE,
      }}
      useRefreshTokens={true}
      useRefreshTokensFallback={true}
      cacheLocation="localstorage"
    >
      <AuthContextProvider>
        {children}
      </AuthContextProvider>
    </Auth0Provider>
  );
};

export default AuthProvider;
