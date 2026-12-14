import type { ReactNode } from "react";
import { FlaskConical, List, Plus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useCurrentUser } from "../hooks/useUsers";
import ArenaAccessDenied from "./ArenaAccessDenied";

// The three admin pages for Arena Challenges, one job each.
const PAGES = [
  { to: "/admin/arena-challenges", key: "list", icon: List },
  { to: "/admin/arena-challenges/new", key: "new", icon: Plus },
  { to: "/admin/arena-challenges/try-prompt", key: "tryPrompt", icon: FlaskConical },
] as const;

// A page of one Arena Challenge (its questions or evaluators) belongs to the
// list, so "All Arena Challenges" stays highlighted there.
const CHALLENGE_PAGE = /^\/admin\/arena-challenges\/[^/]+\/(questions|evaluators)\/?$/;

const linkClass =
  "inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors";
const activeClass = "border-blue-600 bg-blue-600 text-white";
const idleClass =
  "border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700";

interface ArenaAdminLayoutProps {
  // The page's own heading and one line under it.
  title: string;
  subtitle?: string;
  children: ReactNode;
}

// Frame of the Arena Challenge admin pages: only admins get in, and a row of
// buttons moves between the list, creating one, and trying a prompt.
const ArenaAdminLayout = ({ title, subtitle, children }: ArenaAdminLayoutProps) => {
  const { t } = useTranslation();
  const { data: currentUserData, isLoading } = useCurrentUser();
  const { pathname } = useLocation();
  const isCurrent = (key: string, to: string) =>
    pathname.replace(/\/$/, "") === to || (key === "list" && CHALLENGE_PAGE.test(pathname));

  if (isLoading) return null;
  if (currentUserData?.data?.role !== "admin") {
    return <ArenaAccessDenied description={t("arenaAdmin.accessDeniedDesc")} />;
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <nav aria-label={t("arenaAdmin.title")} className="flex flex-wrap gap-2">
        {PAGES.map(({ to, key, icon: Icon }) => (
          <Link
            key={key}
            to={to}
            aria-current={isCurrent(key, to) ? "page" : undefined}
            className={`${linkClass} ${isCurrent(key, to) ? activeClass : idleClass}`}
          >
            <Icon className="w-4 h-4" aria-hidden />
            {t(`arenaAdmin.pages.${key}`)}
          </Link>
        ))}
      </nav>
      <div>
        <h1 className="text-2xl font-bold text-neutral-700 dark:text-neutral-100 mb-1">{title}</h1>
        {subtitle && <p className="text-neutral-600 dark:text-neutral-400">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
};

export default ArenaAdminLayout;
