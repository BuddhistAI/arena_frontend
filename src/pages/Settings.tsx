import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth0 } from "../hooks/useAuth0";
import { useCurrentUser, useUpdateUserProfile } from "../hooks/useUsers";
import { challengeKeys } from "../hooks/useChallenges";
import { platformKeys } from "../hooks/usePlatform";
import ProtectedRoute from "../components/ProtectedRoute";
import {
  User,
  Shield,
  Save,
  LogOut,
  SlidersHorizontal,
  Globe,
} from "lucide-react";
import { ui } from "../components/ui/styles";

// The public username Submissions are published under. The server checks it
// (unique, 3 to 30 of a-z, 0-9, - and _) and its refusal is shown inline.
const UsernameField = ({ current }: { current: string }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const updateProfile = useUpdateUserProfile();
  const [draft, setDraft] = useState(current);
  const [saved, setSaved] = useState(false);
  const error = updateProfile.error?.message;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    updateProfile.mutate(
      { username: draft.trim() },
      {
        onSuccess: () => {
          setSaved(true);
          // Leaderboard rows name submitters by their current username.
          queryClient.invalidateQueries({ queryKey: challengeKeys.leaderboards() });
          // So do evaluation cards, for their publisher.
          queryClient.invalidateQueries({ queryKey: platformKeys.all });
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label
        htmlFor="username"
        className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
      >
        {t("settings.publicUsername")}
      </label>
      <div className="flex gap-3">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-3 flex items-center text-neutral-500 dark:text-neutral-400">
            @
          </span>
          <input
            id="username"
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setSaved(false);
              updateProfile.reset();
            }}
            autoComplete="username"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby="username-hint username-error"
            className={`w-full pl-7 pr-3 py-2 border rounded-md bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
              error
                ? "border-red-500 dark:border-red-400"
                : "border-neutral-300 dark:border-neutral-600"
            }`}
          />
        </div>
        <button
          type="submit"
          disabled={draft.trim() === current || !draft.trim() || updateProfile.isPending}
          className={ui.primary}
        >
          <Save className="w-4 h-4 mr-2" />
          {updateProfile.isPending ? t("settings.savingUsername") : t("settings.saveUsername")}
        </button>
      </div>
      {error ? (
        <p id="username-error" role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : saved ? (
        <p id="username-error" role="status" className="mt-1 text-sm text-green-700 dark:text-green-400">
          {t("settings.usernameSaved")}
        </p>
      ) : null}
      <p id="username-hint" className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
        {t("settings.usernameHint")}
      </p>
    </form>
  );
};

// Whether the models in the user's comparisons may search the web before
// they answer. On unless the user turns it off; it saves at once, and each
// new comparison uses the choice as it was when it started.
const WebSearchSetting = ({ current }: { current: boolean }) => {
  const { t } = useTranslation();
  const updateProfile = useUpdateUserProfile();
  const [saved, setSaved] = useState(false);
  const error = updateProfile.error?.message;

  const toggle = () => {
    setSaved(false);
    updateProfile.mutate({ web_search: !current }, { onSuccess: () => setSaved(true) });
  };

  return (
    <div className="flex items-start justify-between gap-6">
      <div>
        <p
          id="web-search-label"
          className="flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100"
        >
          <Globe className="w-4 h-4" aria-hidden="true" />
          {t("settings.webSearch")}
        </p>
        <p id="web-search-hint" className={`mt-1 ${ui.muted}`}>
          {t("settings.webSearchHint")}
        </p>
        {error ? (
          <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : saved ? (
          <p role="status" className="mt-1 text-sm text-green-700 dark:text-green-400">
            {t("settings.webSearchSaved")}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={current}
        aria-labelledby="web-search-label"
        aria-describedby="web-search-hint"
        disabled={updateProfile.isPending}
        onClick={toggle}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-wait ${
          current ? "bg-blue-600" : "bg-neutral-300 dark:bg-neutral-600"
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
            current ? "translate-x-5.5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
};

const Settings = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuth0();
  const { data: currentUserResponse } = useCurrentUser();
  const username = currentUserResponse?.data?.username;
  const webSearch = currentUserResponse?.data?.web_search;

  const handleLogout = () => {
    logout({
      logoutParams: {
        returnTo: window.location.origin,
      },
    });
  };

  return (
    <ProtectedRoute>
      <div className="py-0">
        <div className="max-w-4xl mx-auto px-4">
          {/* Header */}
          <div className="mb-8">
            <h1 className={`${ui.h1} mb-2`}>
              {t("settings.title")}
            </h1>
            <p className="text-neutral-600 dark:text-neutral-400">
              {t("pages.settings.subtitle")}
            </p>
          </div>

          <div className="space-y-6">
            {/* Profile Settings */}
            <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-sm border border-neutral-200 dark:border-neutral-600">
              <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-600">
                <h2 className="text-lg font-semibold text-neutral-700 dark:text-neutral-100 flex items-center">
                  <User className="w-5 h-5 mr-2" />
                  {t("pages.settings.profileSection")}
                </h2>
              </div>
              <div className="p-6 space-y-6">
                {username !== undefined && (
                  <UsernameField current={username} />
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label
                      htmlFor="displayName"
                      className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
                    >
                      {t("pages.settings.displayName")}
                    </label>
                    <input
                    disabled
                      id="displayName"
                      type="text"
                      defaultValue={user?.name || ""}
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400 cursor-not-allowed rounded-md focus:outline-none focus:ring-0 focus:border-transparent"
                      placeholder={t("pages.settings.displayNamePlaceholder")}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="emailAddress"
                      className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
                    >
                      {t("pages.settings.emailAddress")}
                    </label>
                    <input
                      id="emailAddress"
                      type="email"
                      defaultValue={user?.email || ""}
                      disabled
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-md bg-neutral-50 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400 cursor-not-allowed"
                    />
                   
                  </div>
                </div>

              </div>
            </div>

            {/* Preferences */}
            {webSearch !== undefined && (
              <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-sm border border-neutral-200 dark:border-neutral-600">
                <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-600">
                  <h2 className="text-lg font-semibold text-neutral-700 dark:text-neutral-100 flex items-center">
                    <SlidersHorizontal className="w-5 h-5 mr-2" />
                    {t("settings.preferences")}
                  </h2>
                </div>
                <div className="p-6">
                  <WebSearchSetting current={webSearch} />
                </div>
              </div>
            )}

            {/* Account Security */}
            <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-sm border border-neutral-200 dark:border-neutral-600">
              <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-600">
                <h2 className="text-lg font-semibold text-neutral-700 dark:text-neutral-100 flex items-center">
                  <Shield className="w-5 h-5 mr-2" />
                  {t("pages.settings.securitySection")}
                </h2>
              </div>
              <div className="p-6 space-y-4">
               

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                      {t("auth.signOut")}
                    </p>
                    <p className={ui.muted}>
                      {t("pages.settings.signOutHint")}
                    </p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className={ui.secondary}
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    {t("auth.signOut")}
                  </button>
                </div>
              </div>
            </div>

       
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default Settings;
