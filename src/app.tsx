import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";

import TopNav from "./components/TopNav";
import SiteFooter from "./components/SiteFooter";
import EvaluationTabs from "./components/EvaluationTabs";
import { ToastProvider } from "./components/ToastContainer";
import { QueryErrorBoundary } from "./components/QueryErrorBoundary";
import { hashRedirect, isPublicPage, redirectFor } from "./components/navigation";
import { SUBMISSION_DETAIL_ROUTE } from "./utils/submissionPath";
import FindAI from "./pages/FindAI";
import Landing from "./pages/Landing";

// CSS imports handled in main.tsx
import { useAuth } from "./auth/use-auth-hook";
import { useTheme } from "./hooks/useTheme";
import { useTokenExpiration } from "./hooks/useTokenExpiration";
import { useTranslation } from "react-i18next";
import { findUiLanguage } from "./i18n/languages";

const Home = lazy(() => import("./pages/Home"));
const Arena = lazy(() => import("./pages/Arena"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const Leaderboards = lazy(() => import("./pages/Leaderboards"));
const LeaderboardEmbed = lazy(() => import("./pages/LeaderboardEmbed"));
const Submission = lazy(() => import("./pages/Submission"));
const SubmissionDetail = lazy(() => import("./pages/SubmissionDetail"));
const Profile = lazy(() => import("./pages/Profile"));
const MySubmissions = lazy(() => import("./pages/MySubmissions"));
const Settings = lazy(() => import("./pages/Settings"));
const Docs = lazy(() => import("./pages/Docs"));
const EvaluateAI = lazy(() => import("./pages/EvaluateAI"));
const PlatformLeaderboards = lazy(() => import("./pages/PlatformLeaderboards"));
const Studio = lazy(() => import("./pages/Studio"));
const Resources = lazy(() => import("./pages/Resources"));
const Support = lazy(() => import("./pages/Support"));
const About = lazy(() => import("./pages/About"));
const Partners = lazy(() => import("./pages/Partners"));
const TestSets = lazy(() => import("./pages/TestSets"));
const CreatePaper = lazy(() => import("./pages/CreatePaper"));
const PaperPage = lazy(() => import("./pages/PaperPage"));
const CorrectTexts = lazy(() => import("./pages/CorrectTexts"));
const GradePaper = lazy(() => import("./pages/GradePaper"));
const ConfirmKey = lazy(() => import("./pages/ConfirmKey"));
const ConfirmChoices = lazy(() => import("./pages/ConfirmChoices"));
const StartTest = lazy(() => import("./pages/StartTest"));
const WhatWorks = lazy(() => import("./pages/WhatWorks"));
const ReportMistake = lazy(() => import("./pages/ReportMistake"));
const Improve = lazy(() => import("./pages/Improve"));
const EvaluationHelp = lazy(() => import("./pages/EvaluationHelp"));

const Login = lazy(() => import("./pages/Login"));
const Callback = lazy(() => import("./pages/Callback"));

const padded = (page: React.ReactNode) => <div className="p-4 lg:p-6">{page}</div>;

const App = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, getToken } = useAuth();
  const { t, i18n } = useTranslation();

  // Preserve links shared from the design preview while using real app routes.
  useEffect(() => {
    if (location.pathname !== "/") return;
    const destination = hashRedirect(location.hash);
    if (destination) navigate(destination, { replace: true });
  }, [location.pathname, location.hash, navigate]);

  useEffect(() => {
    const main = document.getElementById("main-content");
    if (main) main.scrollTop = 0;
  }, [location.pathname]);

  // A link to a part of a page (#give, #support…) scrolls to it once the page,
  // which may load late, shows that part.
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id || id.startsWith("/")) return;
    let tries = 0;
    let frame = 0;
    const look = () => {
      const target = document.getElementById(decodeURIComponent(id));
      if (target) target.scrollIntoView?.({ block: "start" });
      else if (++tries < 120) frame = window.requestAnimationFrame(look);
    };
    frame = window.requestAnimationFrame(look);
    return () => window.cancelAnimationFrame(frame);
  }, [location.pathname, location.hash]);

  // Initialize theme system at root level
  useTheme();
  useTokenExpiration();

  // <html lang> lets the browser pick the right glyphs (Simplified vs
  // Traditional) and line breaking; some scripts also need their own font.
  useEffect(() => {
    document.documentElement.lang = i18n.language;
    const fontClass = findUiLanguage(i18n.language)?.fontClass;
    if (!fontClass) return;
    document.body.classList.add(fontClass);
    return () => {
      document.body.classList.remove(fontClass);
    };
  }, [i18n.language]);

  // Store token when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      getToken()
    }
  }, [isAuthenticated, getToken]);

  // Old addresses open their new page, with the query kept (design: "Old addresses").
  const redirect = redirectFor(location.pathname, location.search);

  // Show loading state while auth is initializing
  if (isLoading && !isPublicPage(location.pathname) && !redirect) {
    return <FullScreenLoading message={t("common.loading")} />;
  }
  // The grading screen uses the full height of the window.
  const showFooter = location.pathname !== "/arena";

  return (
    <ToastProvider>
      <div className="min-h-screen ">
        <a href="#main-content" className="skip-link">{t("pages.app.skipToContent")}</a>
        <Routes>
          {/* Embed routes - no header or footer */}
          <Route
            path="/embed/leaderboard/:challengeId"
            element={<Suspense fallback={<FullScreenLoading />}><LeaderboardEmbed /></Suspense>}
          />

          {/* Regular app routes - with the top menu */}
          <Route
            path="/*"
            element={redirect ? <Navigate to={redirect} replace /> : (
              <div className="flex h-dvh flex-col">
                <TopNav />
                <EvaluationTabs />
                <main id="main-content" tabIndex={-1} className="relative flex flex-1 flex-col overflow-auto bg-background outline-none">
                  <div className="flex-1">
                    <QueryErrorBoundary resetKey={location.pathname}><Suspense fallback={<Loading message={t("pages.app.loadingPage")} />}><Routes>
                      <Route path="/login" element={<Suspense fallback={<FullScreenLoading message={t("auth.loadingLogin")} />}><Login /></Suspense>} />
                      <Route path="/callback" element={<Suspense fallback={<FullScreenLoading message={t("auth.authenticating")} />}><Callback /></Suspense>} />
                      <Route path="/" element={<Landing />} />
                      <Route path="/find" element={<FindAI />} />
                      <Route path="/evaluations" element={<PlatformLeaderboards />} />
                      <Route path="/leaderboards" element={<PlatformLeaderboards />} />
                      <Route path="/evaluations/help" element={<EvaluationHelp />} />
                      <Route path="/evaluate" element={<EvaluateAI />} />
                      <Route path="/studio" element={<Studio />} />
                      <Route path="/report" element={<ReportMistake />} />
                      <Route path="/improve" element={<Improve />} />
                      <Route path="/tests" element={<TestSets />} />
                      <Route path="/tests/new" element={<CreatePaper />} />
                      <Route path="/tests/paper/:id" element={<PaperPage />} />
                      <Route path="/tests/paper/:id/correct" element={<CorrectTexts />} />
                      <Route path="/tests/paper/:id/grade" element={<GradePaper />} />
                      <Route path="/tests/paper/:id/key" element={<ConfirmKey />} />
                      <Route path="/tests/paper/:id/choices" element={<ConfirmChoices />} />
                      <Route path="/evaluations/new" element={<StartTest />} />
                      <Route path="/benchmarks" element={<Navigate to={`/tests${location.search}`} replace />} />
                      <Route path="/what-works" element={<WhatWorks />} />
                      <Route path="/resources" element={<Resources />} />
                      <Route path="/resources/test-sets" element={<Navigate to={`/tests${location.search}`} replace />} />
                      <Route path="/support" element={<Support />} />
                      <Route path="/about" element={<About />} />
                      <Route path="/partners" element={<Partners />} />
                      <Route path="/directory" element={<Navigate to={`/resources${location.search}`} replace />} />
                      <Route path="/benchmark_eval" element={padded(<Home />)} />
                      <Route path="/arena" element={<Arena />} />
                      <Route path="/docs" element={padded(<Docs />)} />
                      <Route path="/leaderboards/legacy" element={padded(<Leaderboards />)} />
                      <Route path="/leaderboard/:challengeId" element={padded(<Leaderboard />)} />
                      <Route path={SUBMISSION_DETAIL_ROUTE} element={padded(<SubmissionDetail />)} />
                      <Route path="/submit/:challengeId" element={padded(<Submission />)} />
                      <Route path="/profile" element={padded(<Profile />)} />
                      <Route path="/my-submissions" element={padded(<MySubmissions />)} />
                      <Route path="/settings" element={padded(<Settings />)} />
                      <Route path="*" element={<div className="mx-auto max-w-xl p-8 text-center"><h1 className="text-2xl font-semibold">{t("pages.app.notFoundTitle")}</h1><p className="mt-3 text-neutral-600">{t("pages.app.notFoundHint")}</p><a href="/" className="mt-5 inline-block text-primary-600 underline">{t("site.menu.home")}</a></div>} />
                    </Routes></Suspense></QueryErrorBoundary>
                  </div>
                  {showFooter && <SiteFooter />}
                </main>
              </div>
            )}
          />
        </Routes>

      </div>
    </ToastProvider>
  );
};

export default App;

export const FullScreenLoading: React.FC<{ message?: string }> = ({
  message,
}) => {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen pt-16 flex items-center justify-center">
      <Loading size="lg" message={message ?? t("pages.app.loadingDashboard")} />
    </div>
  );
};
interface LoadingProps {
  size?: "sm" | "md" | "lg";
  message?: string;
  className?: string;
}

export const Loading: React.FC<LoadingProps> = ({
  size = "md",
  message,
  className = "",
}) => {
  const { t } = useTranslation();
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-8 h-8",
    lg: "w-12 h-12",
  };

  const textSizeClasses = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
  };

  return (
    <div className={`flex items-center justify-center py-8 ${className}`}>
      <div className="text-center">
        <div
          className={`inline-block animate-spin rounded-full border-2 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite] ${sizeClasses[size]} text-blue-600 mb-2`}
        />
        <p className={`text-blue-600 ${textSizeClasses[size]}`}>{message ?? t("common.loading")}</p>
      </div>
    </div>
  );
};
