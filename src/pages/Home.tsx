import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Trophy,
  Upload,
  Clock,
  CheckCircle,
  Calendar,
  Edit,
  Github,
  ExternalLink,
  Download,
} from "lucide-react";
import { apiUrl } from "../api/challenge";
import { useChallenges, usePrefetchLeaderboard } from "../hooks/useChallenges";
import { useCurrentUser } from "../hooks/useUsers";

const Home = () => {
  const { t, i18n } = useTranslation();
  const { data: challengesResponse, isLoading, error } = useChallenges();
  const { data: currentUserData } = useCurrentUser();
  const prefetchLeaderboard = usePrefetchLeaderboard();
  const challenges = challengesResponse?.data || [];
  const user = currentUserData?.data;
  const isAdmin = user?.role === "admin";
  const handleMouseEnter = (challengeId: string) => {
    // Prefetch leaderboard data on hover for better UX
    prefetchLeaderboard(challengeId);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "upcoming":
        return <Clock className="w-4 h-4 text-orange-500" />;
      case "completed":
        return <Calendar className="w-4 h-4 text-neutral-500" />;
      default:
        return null;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "active":
        return t("pages.challengeStatus.active");
      case "upcoming":
        return t("pages.challengeStatus.upcoming");
      case "completed":
        return t("pages.challengeStatus.completed");
      default:
        return status;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 dark:border-primary-400 mx-auto"></div>
            <p className="mt-4 text-neutral-600 dark:text-neutral-400">
              {t("pages.home.loading")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center">
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
              <h2 className="text-lg font-semibold text-red-800 dark:text-red-400 mb-2">
                {t("pages.home.loadErrorTitle")}
              </h2>
              <p className="text-red-600 dark:text-red-400">
                {t("pages.home.loadError")}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className="py-0">
      <div className="max-w-7xl mx-auto px-4">
        {/* Modern Header */}
        <div className="flex justify-between items-center">

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-neutral-600 dark:text-neutral-100 mb-2">
            {t('challenges.title')}
          </h1>
          <p className="text-neutral-500 dark:text-neutral-400 text-sm">
            {t('challenges.subtitle')}
          </p>
        </div>
        </div>

        {challenges.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-neutral-500 dark:text-neutral-400 text-lg">
              {t('challenges.noChallenges')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {challenges.map((challenge) => (
              <div
                key={challenge.id}
                className="flex flex-col group bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:border-primary-300 dark:hover:border-primary-600 hover:shadow-xl transition-all duration-300 overflow-hidden"
                onMouseEnter={() => handleMouseEnter(challenge.id)}
              >
                {/* Header with image or gradient */}
                <div className="h-32 bg-gradient-to-br from-primary-500 via-primary-400 to-primary-600 relative overflow-hidden">
                  {challenge.image_uri ? (
                    <>
                      <img
                        src={challenge.image_uri}
                        alt={challenge.title}
                        className="w-full h-full object-cover"
                      />
                      {/* Dark overlay for better text contrast */}
                      <div className="absolute inset-0 bg-black/30" />
                    </>
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-primary-500 via-primary-400 to-primary-600" />
                  )}

                  {/* Status & Category badges */}
                  <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
                    <span
                      className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-md backdrop-blur-sm bg-black/60 text-white border border-white/20 shadow-lg text-shadow-strong`}
                    >
                      {getStatusIcon(challenge.status)}
                      <span className="ml-1">
                        {getStatusText(challenge.status)}
                      </span>
                    </span>
                    <span className="inline-flex items-center px-2 py-1 text-xs font-medium rounded-md backdrop-blur-sm bg-black/60 text-white border border-white/20 shadow-lg text-shadow-strong">
                      {challenge.category?.name || t("pages.home.generalCategory")}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="text-lg font-bold text-neutral-600 dark:text-neutral-100 mb-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors line-clamp-2">
                    {challenge.title || challenge.name}
                  </h3>

                  <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-3 line-clamp-2 flex-1">
                    {challenge.description}
                  </p>

                  {/* Created Date */}
                  <div className="flex items-center text-xs text-neutral-500 dark:text-neutral-400 mb-4">
                    <Calendar className="w-3 h-3 mr-1" />
                    <span>
                      {t("pages.home.created", {
                        date: new Date(challenge.created_at).toLocaleDateString(i18n.language),
                      })}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    <div className="flex space-x-2">
                      <Link
                        to={`/leaderboard/${challenge.id}`}
                        className="flex-1 flex items-center justify-center px-3 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 transition-colors duration-200"
                      >
                        <Trophy className="w-3 h-3 mr-1" />
                        {t("pages.home.board")}
                      </Link>

                      {challenge.status === "active" ? (
                        <Link
                          to={`/submit/${challenge.id}`}
                          className="flex-1 flex items-center justify-center px-3 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-500 transition-colors duration-200"
                        >
                          <Upload className="w-3 h-3 mr-1" />
                          {t("common.submitResults")}
                        </Link>
                      ) : (
                        <button
                          disabled
                          className="flex-1 flex items-center justify-center px-3 py-2 bg-neutral-400 dark:bg-neutral-600 text-white text-sm rounded-lg cursor-not-allowed"
                        >
                          <Upload className="w-3 h-3 mr-1" />
                          {challenge.status === "upcoming" ? t("pages.home.soon") : t("pages.home.closed")}
                        </button>
                      )}
                    </div>

                    {/* Admin Controls */}
                    {isAdmin && (
                      <Link
                        to={`/admin/edit-challenge/${challenge.id}`}
                        className="w-full flex items-center justify-center px-3 py-2 border border-neutral-300 dark:border-neutral-600 text-neutral-600 dark:text-neutral-300 text-sm rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors duration-200"
                      >
                        <Edit className="w-3 h-3 mr-1" />
                        {t("common.edit")}
                      </Link>
                    )}
                    
                    {/* Dataset download: everything needed to run inference
                        and submit (Inputs, sample submission, README, any media).
                        The API redirects to storage, which serves the zip as an
                        attachment, so the page stays. */}
                    {challenge.dataset_download_url && (
                      <a
                        href={apiUrl(challenge.dataset_download_url)}
                        title={t("challenges.downloadDatasetTitle")}
                        className="w-full flex items-center justify-center px-3 py-2 border border-neutral-300 dark:border-neutral-600 text-neutral-600 dark:text-neutral-300 text-sm rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-700 hover:border-primary-300 dark:hover:border-primary-600 hover:text-primary-600 dark:hover:text-primary-400 transition-all duration-200"
                      >
                        <Download className="w-3 h-3 mr-2" />
                        {t("challenges.downloadDataset")}
                      </a>
                    )}

                    {/* Challenge Repo Button */}
                    <a
                      href={challenge.repo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center px-3 py-2 mt-2 border border-neutral-300 dark:border-neutral-600 text-neutral-600 dark:text-neutral-300 text-sm rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-700 hover:border-primary-300 dark:hover:border-primary-600 transition-all duration-200 group"
                    >
                      <Github className="w-3 h-3 mr-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors" />
                      <span className="group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                        {t("pages.home.challengeRepo")}
                      </span>
                      <ExternalLink className="w-3 h-3 ml-2 opacity-60 group-hover:opacity-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-all" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
