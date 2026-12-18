import { useAuth0 } from "../hooks/useAuth0";
import ProtectedRoute from "../components/ProtectedRoute";
import { User, Mail, Calendar, Shield, Trophy, FileText } from "lucide-react";
import { useTranslation } from "react-i18next";

const Profile = () => {
  const { user, isLoading } = useAuth0();
  const { t, i18n } = useTranslation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 dark:border-primary-400 mx-auto"></div>
          <p className="mt-4 text-neutral-600 dark:text-neutral-400">
            {t("pages.profile.loading")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="py-0">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-md overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-primary-600 to-primary-700 dark:from-primary-500 dark:to-primary-600 px-6 py-8">
              <div className="flex items-center space-x-6">
                {user?.picture ? (
                  <img
                    className="w-20 h-20 rounded-full object-cover border-4 border-white dark:border-neutral-700 shadow-lg"
                    src={user.picture}
                    alt={user.name || t("pages.profile.avatarAlt")}
                  />
                ) : (
                  <div className="w-20 h-20 bg-white dark:bg-neutral-800 rounded-full flex items-center justify-center border-4 border-white dark:border-neutral-700 shadow-lg">
                    <User className="w-10 h-10 text-neutral-400 dark:text-neutral-500" />
                  </div>
                )}
                <div className="text-white">
                  <h1 className="text-3xl font-bold">{user?.name || t("pages.profile.defaultName")}</h1>
                  <p className="text-primary-100 dark:text-primary-200 mt-1">
                    {user?.email}
                  </p>
                  <div className="flex items-center mt-2 text-primary-100 dark:text-primary-200">
                    <Calendar className="w-4 h-4 mr-2" />
                    <span className="text-sm">
                      {user?.updated_at
                        ? t("pages.profile.joinedOn", {
                            date: new Date(user.updated_at).toLocaleDateString(i18n.language),
                          })
                        : t("pages.profile.joinedRecently")}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Profile Information */}
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Basic Information */}
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold text-neutral-600 dark:text-neutral-100 mb-4 flex items-center">
                      <User className="w-5 h-5 mr-2" />
                      {t("pages.profile.basicInfo")}
                    </h2>
                    <div className="space-y-3">
                      <div className="flex items-center p-3 bg-neutral-50 dark:bg-neutral-700 rounded-lg">
                        <Mail className="w-5 h-5 text-neutral-400 dark:text-neutral-500 mr-3" />
                        <div>
                          <p className="text-sm text-neutral-500 dark:text-neutral-400">
                            {t("profile.email")}
                          </p>
                          <p className="font-medium text-neutral-600 dark:text-neutral-100">
                            {user?.email || t("pages.profile.notProvided")}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center p-3 bg-neutral-50 dark:bg-neutral-700 rounded-lg">
                        <User className="w-5 h-5 text-neutral-400 dark:text-neutral-500 mr-3" />
                        <div>
                          <p className="text-sm text-neutral-500 dark:text-neutral-400">
                            {t("pages.profile.fullName")}
                          </p>
                          <p className="font-medium text-neutral-600 dark:text-neutral-100">
                            {user?.name || t("pages.profile.notProvided")}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center p-3 bg-neutral-50 dark:bg-neutral-700 rounded-lg">
                        <Shield className="w-5 h-5 text-neutral-400 dark:text-neutral-500 mr-3" />
                        <div>
                          <p className="text-sm text-neutral-500 dark:text-neutral-400">
                            {t("pages.profile.accountStatus")}
                          </p>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400">
                            {user?.email_verified ? t("pages.profile.verified") : t("pages.profile.unverified")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Activity Summary */}
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold text-neutral-600 dark:text-neutral-100 mb-4 flex items-center">
                      <Trophy className="w-5 h-5 mr-2" />
                      {t("pages.profile.activitySummary")}
                    </h2>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                        <div className="flex items-center">
                          <FileText className="w-5 h-5 text-primary-600 dark:text-primary-400 mr-3" />
                          <span className="font-medium text-neutral-600 dark:text-neutral-100">
                            {t("profile.totalSubmissions")}
                          </span>
                        </div>
                        <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                          0
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-700/40 rounded-lg">
                        <div className="flex items-center">
                          <Trophy className="w-5 h-5 text-neutral-600 dark:text-neutral-300 mr-3" />
                          <span className="font-medium text-neutral-600 dark:text-neutral-100">
                            {t("pages.profile.bestRanking")}
                          </span>
                        </div>
                        <span className="text-2xl font-bold text-neutral-700 dark:text-neutral-100">
                          -
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                        <div className="flex items-center">
                          <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400 mr-3" />
                          <span className="font-medium text-neutral-600 dark:text-neutral-100">
                            {t("pages.profile.challengesParticipated")}
                          </span>
                        </div>
                        <span className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                          0
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default Profile;
