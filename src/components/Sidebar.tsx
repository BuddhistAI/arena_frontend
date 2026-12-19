import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Search, Vote, BarChart3, FlaskConical, Library, Heart, BookOpen,
  PanelLeft, PanelLeftOpen, User, LogOut, Settings, FileText,
  Sun, Moon, Monitor, ShieldCheck, Info, Handshake,
} from "lucide-react";
import { useAuth0 } from "../hooks/useAuth0";
import { useTheme } from "../hooks/useTheme";
import { useCurrentUser } from "../hooks/useUsers";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";

export function SidebarToggle({ open, toggle, logo = false, className = "" }: {
  open: boolean;
  toggle?: () => void;
  logo?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const label = open ? t("ui.sidebar.close") : t("ui.sidebar.open");
  const Icon = open ? PanelLeft : PanelLeftOpen;
  return (
    <button type="button" onClick={toggle} aria-expanded={open} aria-controls="app-sidebar"
      aria-label={label}
      className={`group relative z-10 size-11 shrink-0 rounded-full p-1 text-neutral-700 outline-offset-2 dark:text-neutral-200 ${className}`}>
      {logo && <img src="/logo.png" alt="" className="absolute inset-0 hidden size-11 object-contain transition-opacity dark:invert [@media(hover:hover)]:block group-hover:opacity-0 group-focus-visible:opacity-0" />}
      <span className={`flex size-9 items-center justify-center rounded-full bg-neutral-100 transition-colors group-hover:bg-neutral-200 group-focus-visible:bg-neutral-200 dark:bg-neutral-800 dark:group-hover:bg-neutral-700 ${logo ? "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-visible:opacity-100" : ""}`}>
        <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
      </span>
      <span aria-hidden="true" className="pointer-events-none absolute left-full top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-xl bg-black px-3 py-2 text-xs font-medium text-white group-focus-visible:block [@media(hover:hover)]:group-hover:block">
        {label}
      </span>
    </button>
  );
}

interface SidebarProps {
  isOpen?: boolean;
  onToggle?: () => void;
  isMobileMenuOpen?: boolean;
  onCloseMobileMenu?: () => void;
}

const primaryNavigation = [
  { label: "sidebar.find", path: "/find", icon: Search, matches: (path: string) => path === "/" || path === "/find" },
  { label: "sidebar.evaluate", path: "/evaluate", icon: Vote, matches: (path: string) => ["/evaluate", "/arena", "/benchmark_eval", "/benchmarks"].includes(path) },
  { label: "sidebar.leaderboards", path: "/leaderboards", icon: BarChart3, matches: (path: string) => path.startsWith("/leaderboard") },
  { label: "sidebar.studio", path: "/studio", icon: FlaskConical, matches: (path: string) => path.startsWith("/studio") || path.startsWith("/submit/") },
  { label: "sidebar.resources", path: "/resources", icon: Library, matches: (path: string) => path === "/resources" || path.startsWith("/resources/") || path === "/directory" },
];
const secondaryNavigation = [
  { label: "sidebar.about", path: "/about", icon: Info },
  { label: "sidebar.partners", path: "/partners", icon: Handshake },
  { label: "sidebar.support", path: "/support", icon: Heart },
  { label: "sidebar.docs", path: "/docs", icon: BookOpen },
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
    <aside ref={panel} id="app-sidebar" aria-label={t("ui.sidebar.appNavigation")}
      className={`fixed inset-y-0 left-0 z-40 ${expanded ? "w-64" : "w-16"} ${isMobileMenuOpen ? "flex" : "hidden lg:flex"} flex-col border-r border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900 transition-[width] duration-200`}>
      <div className="relative min-h-16 shrink-0">
        <div className="absolute left-3 top-1 lg:left-2.5">
          <SidebarToggle open toggle={onCloseMobileMenu} className="lg:hidden" />
          {onToggle && <SidebarToggle open={expanded} logo={!expanded} toggle={onToggle} className="hidden lg:block" />}
        </div>
        {(expanded || !onToggle) && (
          <Link to="/find" onClick={onCloseMobileMenu} className="mx-auto block w-fit px-4 pt-3 pb-2" aria-label={t("ui.sidebar.home")}>
            <img src="/logo.png" alt="" width="400" height="400" className="h-auto max-h-[14dvh] w-28 object-contain dark:invert" />
          </Link>
        )}
      </div>
      {/* Everything under the logo scrolls as one, so on a short screen or with
          the account menu open no part is squeezed into a scroll area of its
          own. The logo row stays outside: its tooltip reaches past the panel. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
      <div className={`flex-1 ${expanded ? "px-4" : "px-1"}`}>
        <nav aria-label={t("ui.sidebar.mainNavigation")} className="space-y-1">
          {primaryNavigation.map(({ label, path, icon: Icon, matches }) => (
            <Link key={path} to={path} onClick={onCloseMobileMenu} className={linkClass(matches(pathname))} aria-current={matches(pathname) ? "page" : undefined} title={expanded ? undefined : t(label)}>
              <Icon size={19} className="shrink-0" aria-hidden="true" />{expanded && t(label)}
            </Link>
          ))}
        </nav>
        {expanded && user?.role === "admin" && <details className="mt-7 text-sm text-neutral-500 dark:text-neutral-400">
          <summary className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-800"><ShieldCheck size={16} />{t("sidebar.administration")}</summary>
          <nav aria-label={t("sidebar.administration")} className="mt-1 space-y-1 pl-2">
            <Link className={linkClass(false)} to="/studio?action=users" onClick={onCloseMobileMenu}>{t("sidebar.usersAndAccess")}</Link>
            <Link className={linkClass(false)} to="/studio?action=funding" onClick={onCloseMobileMenu}>{t("sidebar.fundingAndKeys")}</Link>
            <Link className={linkClass(false)} to="/studio?action=names" onClick={onCloseMobileMenu}>{t("sidebar.taskAndTagNames")}</Link>
          </nav>
        </details>}
      </div>
      <div className={`${expanded ? "px-4" : "px-1"} pb-4 pt-4`}>
        <nav aria-label={t("ui.sidebar.helpAndSupport")} className="mb-4 space-y-1">
          {secondaryNavigation.map(({ label, path, icon: Icon }) => <Link key={path} to={path} onClick={onCloseMobileMenu} className={linkClass(pathname === path)} aria-current={pathname === path ? "page" : undefined} title={expanded ? undefined : t(label)}><Icon size={18} aria-hidden="true" />{expanded && t(label)}</Link>)}
        </nav>
        <div className="border-t border-neutral-200 pt-4 dark:border-neutral-700">
          <div className={`mb-3 flex items-center ${expanded ? "justify-between px-2" : "flex-col justify-center gap-1"}`}>
            <LanguageSwitcher compact={!expanded} />
            <button type="button" onClick={() => setTheme(themes[(themes.indexOf(theme) + 1) % themes.length])} className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800" aria-label={t("ui.sidebar.themeButton", { theme: t(`settings.${theme}`) })} title={t("ui.sidebar.themeTitle", { theme: t(`settings.${theme}`) })}><ThemeIcon size={17} /></button>
          </div>
          {isAuthenticated ? <details className="group">
            <summary className={`flex cursor-pointer list-none items-center gap-2 rounded-xl p-2 text-sm text-neutral-800 hover:bg-neutral-50 dark:text-neutral-100 dark:hover:bg-neutral-800 ${expanded ? "" : "justify-center"}`} title={expanded ? undefined : t("sidebar.account")}>
              {currentUserData?.data?.photo_url ? <img src={currentUserData.data.photo_url} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600"><User size={17} /></span>}
              {expanded && <span className="truncate font-medium">{user?.name || user?.email || t("sidebar.yourAccount")}</span>}
            </summary>
            <div className="mt-2 space-y-1">
              {[{ to: "/profile", icon: User, label: t("navigation.profile") }, { to: "/my-submissions", icon: FileText, label: t("navigation.mySubmissions") }, { to: "/settings", icon: Settings, label: t("navigation.settings") }].map(({ to, icon: Icon, label }) => <Link key={to} to={to} onClick={onCloseMobileMenu} className={linkClass(pathname === to)} title={expanded ? undefined : label}><Icon size={16} />{expanded && label}</Link>)}
              <button type="button" onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })} className={`${linkClass(false)} w-full`} title={expanded ? undefined : t("auth.signOut")}><LogOut size={16} />{expanded && t("auth.signOut")}</button>
            </div>
          </details> : <button type="button" disabled={isLoading} onClick={() => loginWithRedirect({ appState: { returnTo: `${window.location.pathname}${window.location.search}` } })} className={`flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60 ${expanded ? "px-4 py-2.5 text-sm font-medium" : "p-3"}`} aria-label={t("sidebar.signIn")}><User size={17} />{expanded && (isLoading ? t("common.loading") : t("sidebar.signIn"))}</button>}
        </div>
      </div>
      </div>
    </aside>
  );
}
