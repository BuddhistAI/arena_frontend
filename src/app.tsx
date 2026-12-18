import { useState, lazy, Suspense, useEffect } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";

import Sidebar, { SidebarToggle } from "./components/Sidebar";
import { ToastProvider } from "./components/ToastContainer";
import { QueryErrorBoundary } from "./components/QueryErrorBoundary";







import { SUBMISSION_DETAIL_ROUTE } from "./utils/submissionPath";











import FindAI from "./pages/FindAI";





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
const CreateChallenge = lazy(() => import("./pages/CreateChallenge"));
const EditChallenge = lazy(() => import("./pages/EditChallenge"));
const AdminArenaChallenges = lazy(() => import("./pages/AdminArenaChallenges"));
const AdminArenaChallengeNew = lazy(() => import("./pages/AdminArenaChallengeNew"));
const AdminArenaTryPrompt = lazy(() => import("./pages/AdminArenaTryPrompt"));
const AdminArenaChallengeSection = lazy(() => import("./pages/AdminArenaChallengeSection"));
const AdminArenaBattles = lazy(() => import("./pages/AdminArenaBattles"));
const Docs = lazy(() => import("./pages/Docs"));
const EvaluateAI = lazy(() => import("./pages/EvaluateAI"));
const PlatformLeaderboards = lazy(() => import("./pages/PlatformLeaderboards"));
const Studio = lazy(() => import("./pages/Studio"));
const Resources = lazy(() => import("./pages/Resources"));
const Support = lazy(() => import("./pages/Support"));
const About = lazy(() => import("./pages/About"));
const Partners = lazy(() => import("./pages/Partners"));
const TestSets = lazy(() => import("./pages/TestSets"));

const Login = lazy(() => import("./pages/Login"));
const Callback = lazy(() => import("./pages/Callback"));


const App = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, getToken } = useAuth();
  const { t, i18n } = useTranslation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Preserve links shared from the design preview while using real app routes.
  useEffect(() => {
    if (location.pathname !== "/" || !location.hash.startsWith("#/")) return;
    const legacy = location.hash.slice(1);
    const [path, query] = legacy.split("?");
    const aliases: Record<string, string> = { "/benchmarks": "/evaluate", "/directory": "/resources" };
    const destination = aliases[path] || path;
    if (["/find", "/evaluate", "/leaderboards", "/studio", "/resources", "/support", "/docs", "/arena"].includes(destination)) {
      navigate(destination + (query ? `?${query}` : ""), { replace: true });
    }
  }, [location.pathname, location.hash, navigate]);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    const main = document.getElementById("main-content");
    if (main) main.scrollTop = 0;
  }, [location.pathname]);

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

  // Show loading state while auth is initializing
  const isPublicPage = ["/", "/find", "/evaluate", "/leaderboards", "/resources", "/support", "/docs", "/directory", "/benchmarks"].includes(location.pathname);
  if (isLoading && !isPublicPage) {
    return <FullScreenLoading message={t("common.loading")} />;
  }
  



  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <ToastProvider>
      <div className="min-h-screen ">
        <a href="#main-content" className="skip-link">{t("pages.app.skipToContent")}</a>
        <Routes>
          {/* Embed routes - no sidebar */}
          <Route
            path="/embed/leaderboard/:challengeId"
            element={<Suspense fallback={<FullScreenLoading />}><LeaderboardEmbed /></Suspense>}
          />

          {/* Regular app routes - with sidebar */}
          <Route
            path="/*"
            element={
              <>
                {/* Sidebar - Desktop and Mobile */}
                <Sidebar 
                  isOpen={isSidebarOpen} 
                  onToggle={toggleSidebar}
                  isMobileMenuOpen={isMobileMenuOpen}
                  onCloseMobileMenu={closeMobileMenu}
                />

                {/* Mobile Sidebar Overlay */}
                {isMobileMenuOpen && (
                  <div className="fixed inset-0 z-20 lg:hidden">
                    <button
                      className="fixed inset-0 bg-black/20 bg-opacity-50 border-0 p-0"
                      onClick={closeMobileMenu}
                      aria-label={t("pages.app.dismissNavigation")}
                    />
                  </div>
                )}

                {/* Main Content Area */}
                <div
                  className={`transition-all  duration-300 ${
                    isSidebarOpen ? "lg:ml-64" : "lg:ml-16"
                  } ml-0 h-dvh flex flex-col`}
                >
                  <div className="shrink-0 bg-background px-3 py-1 lg:hidden">
                    <SidebarToggle open={isMobileMenuOpen} toggle={toggleMobileMenu}
                      className={isMobileMenuOpen ? "opacity-0" : ""} />
                  </div>
                  {/* Main Content */}
                  <main id="main-content" tabIndex={-1} className="flex-1 relative overflow-auto bg-background outline-none">
                    <QueryErrorBoundary resetKey={location.pathname}><Suspense fallback={<Loading message={t("pages.app.loadingPage")} />}><Routes>
                      <Route
                        path="/login"
                        element={
                          <Suspense
                            fallback={
                              <FullScreenLoading message={t("auth.loadingLogin")} />
                            }
                          >
                            <Login />
                          </Suspense>
                        }
                      />
                      <Route
                        path="/callback"
                        element={
                          <Suspense
                            fallback={
                              <FullScreenLoading message={t("auth.authenticating")} />
                            }
                          >
                            <Callback />
                          </Suspense>
                        }
                      />
                      <Route path="/" element={<FindAI />} />
                      <Route path="/find" element={<FindAI />} />
                      <Route path="/evaluate" element={<EvaluateAI />} />
                      <Route path="/studio" element={<Studio />} />
                      <Route path="/resources" element={<Resources />} />
                      <Route path="/support" element={<Support />} />
                      <Route path="/resources/test-sets" element={<TestSets />} />
                      <Route path="/about" element={<About />} />
                      <Route path="/partners" element={<Partners />} />
                      <Route path="/directory" element={<Navigate to={`/resources${location.search}`} replace />} />
                      <Route path="/benchmarks" element={<Navigate to={`/evaluate${location.search}`} replace />} />
                      <Route
                        path="/benchmark_eval"
                        element={
                          <div className="p-4 lg:p-6">
                            <Home />
                          </div>
                        }
                      />
                      <Route path="/arena" element={<Arena />} />
                      <Route
                        path="/docs"
                        element={
                          <div className="p-4 lg:p-6">
                            <Docs />
                          </div>
                        }
                      />
                      <Route
                        path="/leaderboards"
                        element={<PlatformLeaderboards />}
                      />
                      <Route
                        path="/leaderboards/legacy"
                        element={
                          <div className="p-4 lg:p-6">
                            <Leaderboards />
                          </div>
                        }
                      />
                      <Route
                        path="/leaderboard/:challengeId"
                        element={
                          <div className="p-4 lg:p-6">
                            <Leaderboard />
                          </div>
                        }
                      />
                      <Route
                        path={SUBMISSION_DETAIL_ROUTE}
                        element={
                          <div className="p-4 lg:p-6">
                            <SubmissionDetail />
                          </div>
                        }
                      />

                      <Route
                        path="/submit/:challengeId"
                        element={
                          <div className="p-4 lg:p-6">
                            <Submission />
                          </div>
                        }
                      />
                      <Route
                        path="/profile"
                        element={
                          <div className="p-4 lg:p-6">
                            <Profile />
                          </div>
                        }
                      />
                      <Route
                        path="/my-submissions"
                        element={
                          <div className="p-4 lg:p-6">
                            <MySubmissions />
                          </div>
                        }
                      />
                      <Route
                        path="/settings"
                        element={
                          <div className="p-4 lg:p-6">
                            <Settings />
                          </div>
                        }
                      />
                      <Route
                        path="/admin/create-challenge"
                        element={
                          <div className="p-4 lg:p-6">
                            <CreateChallenge />
                          </div>
                        }
                      />
                      <Route
                        path="/admin/edit-challenge/:challengeId"
                        element={
                          <div className="p-4 lg:p-6">
                            <EditChallenge />
                          </div>
                        }
                      />
                      <Route
                        path="/admin/arena-challenges"
                        element={
                          <div className="p-4 lg:p-6">
                            <AdminArenaChallenges />
                          </div>
                        }
                      />
                      <Route
                        path="/admin/arena-challenges/new"
                        element={
                          <div className="p-4 lg:p-6">
                            <AdminArenaChallengeNew />
                          </div>
                        }
                      />
                      <Route
                        path="/admin/arena-challenges/try-prompt"
                        element={
                          <div className="p-4 lg:p-6">
                            <AdminArenaTryPrompt />
                          </div>
                        }
                      />
                      <Route
                        path="/admin/arena-challenges/:arenaChallengeId/questions"
                        element={
                          <div className="p-4 lg:p-6">
                            <AdminArenaChallengeSection section="questions" />
                          </div>
                        }
                      />
                      <Route
                        path="/admin/arena-challenges/:arenaChallengeId/evaluators"
                        element={
                          <div className="p-4 lg:p-6">
                            <AdminArenaChallengeSection section="evaluators" />
                          </div>
                        }
                      />
                      <Route
                        path="/admin/arena-battles"
                        element={
                          <div className="p-4 lg:p-6">
                            <AdminArenaBattles />
                          </div>
                        }
                      />
                      <Route path="*" element={<div className="mx-auto max-w-xl p-8 text-center"><h1 className="text-2xl font-semibold">{t("pages.app.notFoundTitle")}</h1><p className="mt-3 text-neutral-600">{t("pages.app.notFoundHint")}</p><a href="/find" className="mt-5 inline-block text-primary-600 underline">{t("sidebar.find")}</a></div>} />
                    </Routes></Suspense></QueryErrorBoundary>
                  </main>
                </div>
              </>
            }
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 pt-16 flex items-center justify-center">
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
