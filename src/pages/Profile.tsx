import { useAuth0 } from "../hooks/useAuth0";
import ProtectedRoute from "../components/ProtectedRoute";
import { User, Mail, Calendar, Shield, Trophy, Vote, Swords, MessageSquarePlus, FlaskConical } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import ProfilePhoto from "../components/ProfilePhoto";
import { useCurrentUser, useMyActivity } from "../hooks/useUsers";
import ScholarBackgroundForm from "../components/profile/ScholarBackgroundForm";

const Profile = () => {
  const { user, isLoading } = useAuth0();
  const { data: currentUserData } = useCurrentUser();
  const me = currentUserData?.data;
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
                <ProfilePhoto photoUrl={me?.photo_url} name={user?.name} />
                <div className="text-white">
                  <h1 className="text-3xl font-bold">{user?.name || t("pages.profile.defaultName")}</h1>
                  <p className="text-primary-100 dark:text-primary-200 mt-1">
                    {user?.email}
                  </p>
                  <div className="flex items-center mt-2 text-primary-100 dark:text-primary-200">
                    <Calendar className="w-4 h-4 mr-2" />
                    <span className="text-sm">
                      {me?.created_at
                        ? t("pages.profile.joinedOn", {
                            date: new Date(me.created_at).toLocaleDateString(i18n.language, { dateStyle: "long" }),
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
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              user?.email_verified
                                ? "bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400"
                                : "bg-amber-100 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300"
                            }`}
                          >
                            {user?.email_verified ? t("pages.profile.verified") : t("pages.profile.unverified")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Activity Summary */}
                <ActivitySummary />
              </div>
            </div>
          </div>
          <div className="mt-6">
            <ScholarBackgroundForm />
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

/** The person's own votes, questions and evaluations, counted by the server. */
function ActivitySummary() {
  const { t, i18n } = useTranslation();
  const activity = useMyActivity();
  const number = (value: number) => value.toLocaleString(i18n.language);
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-neutral-600 dark:text-neutral-100 mb-4 flex items-center">
          <Trophy className="w-5 h-5 mr-2" aria-hidden />
          {t("pages.profile.activitySummary")}
        </h2>
        {activity.isPending ? (
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{t("pages.profile.activity.loading")}</p>
        ) : activity.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">{t("pages.profile.activity.failed")}</p>
            <button
              type="button"
              onClick={() => void activity.refetch()}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-700"
            >
              {t("pages.profile.activity.retry")}
            </button>
          </div>
        ) : (
          <dl className="space-y-3">
            <Count icon={<Vote className="w-5 h-5" aria-hidden />} label={t("pages.profile.activity.votes")} value={number(activity.data.votes)} />
            <Count icon={<Swords className="w-5 h-5" aria-hidden />} label={t("pages.profile.activity.challengesVotedIn")} value={number(activity.data.challenges_voted_in)} />
            <Count icon={<MessageSquarePlus className="w-5 h-5" aria-hidden />} label={t("pages.profile.activity.questionsAccepted")} value={number(activity.data.questions_accepted)} />
            <Count icon={<FlaskConical className="w-5 h-5" aria-hidden />} label={t("pages.profile.activity.evaluationsCreated")} value={number(activity.data.evaluations_created)} />
          </dl>
        )}
      </div>
    </div>
  );
}

function Count({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 bg-neutral-50 dark:bg-neutral-700/40 rounded-lg">
      <dt className="flex items-center gap-3 font-medium text-neutral-600 dark:text-neutral-100">
        <span className="text-neutral-400 dark:text-neutral-500">{icon}</span>
        {label}
      </dt>
      <dd className="text-2xl font-bold text-neutral-800 dark:text-neutral-100 tabular-nums">{value}</dd>
    </div>
  );
}

export default Profile;
