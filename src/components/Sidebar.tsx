import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Search, Vote, BarChart3, FlaskConical, Library, Heart, BookOpen,
  ChevronLeft, ChevronRight, User, LogOut, Settings, FileText,
  Sun, Moon, Monitor, ShieldCheck, X,
} from "lucide-react";
import { useAuth0 } from "../hooks/useAuth0";
import { useTheme } from "../hooks/useTheme";
import { useCurrentUser } from "../hooks/useUsers";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";

interface SidebarProps {
  isOpen?: boolean;
  onToggle?: () => void;
  isMobileMenuOpen?: boolean;
  onCloseMobileMenu?: () => void;
}

const primaryNavigation = [
  { label: "Find AI", path: "/find", icon: Search, matches: (path: string) => path === "/" || path === "/find" },
  { label: "Evaluate AI", path: "/evaluate", icon: Vote, matches: (path: string) => ["/evaluate", "/arena", "/benchmark_eval", "/benchmarks"].includes(path) },
  { label: "Leaderboards", path: "/leaderboards", icon: BarChart3, matches: (path: string) => path.startsWith("/leaderboard") },
  { label: "Studio", path: "/studio", icon: FlaskConical, matches: (path: string) => path.startsWith("/studio") || path.startsWith("/admin") || path.startsWith("/submit/") },
  { label: "Resources", path: "/resources", icon: Library, matches: (path: string) => path === "/resources" || path === "/directory" },
];
const secondaryNavigation = [
  { label: "Support", path: "/support", icon: Heart },
  { label: "Docs", path: "/docs", icon: BookOpen },
];

export default function Sidebar({ isOpen = true, onToggle, isMobileMenuOpen = false, onCloseMobileMenu }: SidebarProps) {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const { user: auth0User, loginWithRedirect, logout, isAuthenticated, isLoading } = useAuth0();
  const { data: currentUserData } = useCurrentUser();
  const { theme, setTheme } = useTheme();
  const panel = useRef<HTMLElement>(null);
  const user = isAuthenticated ? currentUserData?.data || auth0User : undefined;
  const expanded = isOpen || isMobileMenuOpen;
  const themes = ["light", "dark", "system"] as const;
  const ThemeIcon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusable = () => Array.from(panel.current?.querySelectorAll<HTMLElement>(
      'a[href],button:not([disabled]),summary,select,input,[tabindex="0"]',
    ) || []).filter(element => element.getClientRects().length > 0);
    focusable()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseMobileMenu?.();
      if (event.key !== "Tab") return;
      const elements = focusable();
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("keydown", onKeyDown); previous?.focus(); };
  }, [isMobileMenuOpen, onCloseMobileMenu]);

  const linkClass = (active: boolean) => `flex items-center gap-3 rounded-xl ${expanded ? "px-3 py-3" : "p-3 justify-center"} text-sm font-medium transition-colors ${active
    ? "bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300"
    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"}`;

  return (
    <aside ref={panel} id="app-sidebar" aria-label="Application navigation"
      className={`fixed inset-y-0 left-0 z-40 ${expanded ? "w-64" : "w-16"} ${isMobileMenuOpen ? "flex" : "hidden lg:flex"} flex-col border-r border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900 transition-[width] duration-200`}>
      <div className={`flex min-h-24 items-center ${expanded ? "justify-between px-5" : "justify-center px-2"}`}>
        <Link to="/find" onClick={onCloseMobileMenu} className="flex min-w-0 items-center gap-3" aria-label="Buddhist AI home">
          <img src="/logo.png" alt="" className={`${expanded ? "h-10 w-10" : "h-9 w-9"} object-contain dark:invert`} />
          {expanded && <span className="leading-tight"><span className="block text-lg font-semibold tracking-tight text-neutral-900 dark:text-white">Buddhist AI</span><span className="mt-1 block text-[10px] font-semibold tracking-[.22em] text-neutral-500">ARENA</span></span>}
        </Link>
        {expanded && <button type="button" onClick={onCloseMobileMenu} className="p-2 lg:hidden text-neutral-500" aria-label="Close navigation"><X size={20} /></button>}
        {expanded && onToggle && <button type="button" onClick={onToggle} className="hidden p-1 lg:block text-neutral-400 hover:text-neutral-800 dark:hover:text-white" aria-label="Collapse navigation"><ChevronLeft size={16} /></button>}
      </div>
      {!expanded && onToggle && <button type="button" onClick={onToggle} className="mx-auto mb-3 p-2 text-neutral-500" aria-label="Expand navigation"><ChevronRight size={16} /></button>}
      <div className={`flex-1 overflow-y-auto ${expanded ? "px-4" : "px-1"}`}>
        <nav aria-label="Main navigation" className="space-y-1">
          {primaryNavigation.map(({ label, path, icon: Icon, matches }) => (
            <Link key={path} to={path} onClick={onCloseMobileMenu} className={linkClass(matches(pathname))} aria-current={matches(pathname) ? "page" : undefined} title={expanded ? undefined : label}>
              <Icon size={19} className="shrink-0" aria-hidden="true" />{expanded && label}
            </Link>
          ))}
        </nav>
        {expanded && user?.role === "admin" && <details className="mt-7 text-sm text-neutral-500 dark:text-neutral-400">
          <summary className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-800"><ShieldCheck size={16} />Administration</summary>
          <nav aria-label="Administration" className="mt-1 space-y-1 pl-2">
            <Link className={linkClass(pathname === "/admin/arena-challenges")} to="/admin/arena-challenges" onClick={onCloseMobileMenu}>Manage evaluations</Link>
            <Link className={linkClass(pathname === "/admin/arena-battles")} to="/admin/arena-battles" onClick={onCloseMobileMenu}>Review battles</Link>
            <Link className={linkClass(pathname === "/admin/create-challenge")} to="/admin/create-challenge" onClick={onCloseMobileMenu}>Create script benchmark</Link>
          </nav>
        </details>}
      </div>
      <div className={`${expanded ? "px-4" : "px-1"} pb-4 pt-4`}>
        <nav aria-label="Help and support" className="mb-4 space-y-1">
          {secondaryNavigation.map(({ label, path, icon: Icon }) => <Link key={path} to={path} onClick={onCloseMobileMenu} className={linkClass(pathname === path)} aria-current={pathname === path ? "page" : undefined} title={expanded ? undefined : label}><Icon size={18} aria-hidden="true" />{expanded && label}</Link>)}
        </nav>
        <div className="border-t border-neutral-200 pt-4 dark:border-neutral-700">
          <div className={`mb-3 flex items-center ${expanded ? "justify-between gap-2 px-2" : "justify-center"}`}>
            {expanded && <LanguageSwitcher variant="toggle" />}
            <button type="button" onClick={() => setTheme(themes[(themes.indexOf(theme) + 1) % themes.length])} className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800" aria-label={`Theme: ${theme}. Switch theme.`} title={`Theme: ${theme}`}><ThemeIcon size={17} /></button>
          </div>
          {isAuthenticated ? <details className="group">
            <summary className={`flex cursor-pointer list-none items-center gap-2 rounded-xl p-2 text-sm text-neutral-800 hover:bg-neutral-50 dark:text-neutral-100 dark:hover:bg-neutral-800 ${expanded ? "" : "justify-center"}`} title={expanded ? undefined : "Account"}>
              {user?.picture ? <img src={user.picture} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600"><User size={17} /></span>}
              {expanded && <span className="truncate font-medium">{user?.name || user?.email || "Your account"}</span>}
            </summary>
            <div className="mt-2 space-y-1">
              {[{ to: "/profile", icon: User, label: t("navigation.profile") }, { to: "/my-submissions", icon: FileText, label: t("navigation.mySubmissions") }, { to: "/settings", icon: Settings, label: t("navigation.settings") }].map(({ to, icon: Icon, label }) => <Link key={to} to={to} onClick={onCloseMobileMenu} className={linkClass(pathname === to)} title={expanded ? undefined : label}><Icon size={16} />{expanded && label}</Link>)}
              <button type="button" onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })} className={`${linkClass(false)} w-full`} title={expanded ? undefined : t("auth.signOut")}><LogOut size={16} />{expanded && t("auth.signOut")}</button>
            </div>
          </details> : <button type="button" disabled={isLoading} onClick={() => loginWithRedirect({ appState: { returnTo: `${window.location.pathname}${window.location.search}` } })} className={`flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60 ${expanded ? "px-4 py-2.5 text-sm font-medium" : "p-3"}`} aria-label="Sign in to contribute"><User size={17} />{expanded && (isLoading ? "Loading…" : "Sign in to contribute")}</button>}
        </div>
      </div>
    </aside>
  );
}
