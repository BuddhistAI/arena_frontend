import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertTriangle, LogOut, Menu, User, X } from "lucide-react";
import { useAuth0 } from "../hooks/useAuth0";
import { useCurrentUser } from "../hooks/useUsers";
import { useMyAssignments } from "../hooks/useMyAssignments";
import { useInboxSummary } from "../hooks/useCommunity";
import LanguageMenu, { LanguageChoices } from "./LanguageSwitcher";
import { FooterLink } from "./SiteFooter";
import { FOOTER_LINKS, MENU, activeMenuItem } from "./navigation";

function Count({ value, label }: { value: number; label: string }) {
  if (!value) return null;
  return (
    <span className="ml-auto rounded-full bg-primary-600 px-2 py-0.5 text-xs font-semibold text-white dark:bg-primary-400 dark:text-neutral-950">
      <span aria-hidden="true">{value}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** The account items: one list for the account menu and the phone panel. */
function useAccountItems() {
  const { t } = useTranslation();
  const { data: currentUser } = useCurrentUser();
  const { toGrade } = useMyAssignments();
  const inbox = useInboxSummary();
  const isAdmin = currentUser?.data?.role === "admin";
  const items: { to: string; label: string; count?: number; countLabel?: string }[] = [
    { to: "/profile", label: t("navigation.profile") },
    // The same names as the Test AIs tabs.
    { to: "/studio", label: t("site.tabs.create") },
    { to: "/evaluate", label: t("site.tabs.grade"), count: toGrade.length,
      countLabel: t("site.account.assignmentCount", { count: toGrade.length }) },
    { to: "/my-submissions", label: t("navigation.mySubmissions") },
    { to: "/settings", label: t("navigation.settings") },
  ];
  const admin: typeof items = isAdmin ? [
    { to: "/studio?action=users", label: t("sidebar.usersAndAccess") },
    { to: "/studio?action=funding", label: t("sidebar.fundingAndKeys") },
    { to: "/studio?action=names", label: t("sidebar.taskAndTagNames") },
    { to: "/studio?action=skills", label: t("sidebar.officialSkills") },
    { to: "/studio?action=inbox", label: t("site.account.inbox"), count: inbox.data?.total ?? 0,
      countLabel: t("site.account.inboxCount", { count: inbox.data?.total ?? 0 }) },
  ] : [];
  return { items, admin };
}

/** Who is signed in: the name and the email, at the top of the account menu. */
function AccountHeader() {
  const { t } = useTranslation();
  const { user: auth0User } = useAuth0();
  const { data: currentUser } = useCurrentUser();
  const name = currentUser?.data?.name || auth0User?.name || "";
  const email = currentUser?.data?.email || auth0User?.email || "";
  const first = name || email || t("sidebar.yourAccount");
  return (
    <div className="mb-2 border-b border-neutral-200 px-3 pb-2 pt-1 dark:border-neutral-700">
      <p className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-50">{first}</p>
      {email && email !== first && (
        <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">{email}</p>
      )}
    </div>
  );
}

function AccountLinks({ onChoose, itemClass, header = true }: { onChoose: () => void; itemClass: string; header?: boolean }) {
  const { t } = useTranslation();
  const { logout } = useAuth0();
  const { items, admin } = useAccountItems();
  return (
    <>
      {header && <AccountHeader />}
      <ul className="space-y-0.5">
        {items.map((item) => (
          <li key={item.to}>
            <Link to={item.to} onClick={onChoose} className={itemClass}>
              {item.label}
              <Count value={item.count ?? 0} label={item.countLabel ?? ""} />
            </Link>
          </li>
        ))}
      </ul>
      {admin.length > 0 && (
        <>
          <p className="mt-3 px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
            {t("sidebar.administration")}
          </p>
          <ul className="space-y-0.5">
            {admin.map((item) => (
              <li key={item.to}>
                <Link to={item.to} onClick={onChoose} className={itemClass}>
                  {item.label}
                  <Count value={item.count ?? 0} label={item.countLabel ?? ""} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-2 border-t border-neutral-200 pt-2 dark:border-neutral-700">
        <button type="button"
          className={`${itemClass} w-full !text-red-700 hover:!bg-red-50 dark:!text-red-400 dark:hover:!bg-red-950/40`}
          onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}>
          <LogOut size={16} aria-hidden="true" />
          {t("auth.signOut")}
        </button>
      </div>
    </>
  );
}

function SignInButton({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { loginWithRedirect, isLoading } = useAuth0();
  return (
    <button type="button" disabled={isLoading}
      onClick={() => loginWithRedirect({ appState: { returnTo: `${window.location.pathname}${window.location.search}` } })}
      className={`inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60 dark:bg-primary-400 dark:text-neutral-950 dark:hover:bg-primary-300 ${className}`}>
      <User size={16} aria-hidden="true" />
      {t("navigation.login")}
    </button>
  );
}

// "Report an AI mistake": like the menu items, with its own icon color.
const REPORT = "min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 aria-[current=page]:bg-primary-50 aria-[current=page]:text-primary-800 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white dark:aria-[current=page]:bg-primary-900/30 dark:aria-[current=page]:text-primary-200 [&>svg]:shrink-0 [&>svg]:text-saffron-700 dark:[&>svg]:text-saffron-300";

// "Improve AI" is gold everywhere: the title of Home, its band and its page.
const GOLD = "text-saffron-800 hover:bg-saffron-50 aria-[current=page]:bg-saffron-50 dark:text-saffron-300 dark:hover:bg-saffron-950 dark:aria-[current=page]:bg-saffron-950";

const MENU_ITEM = "flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800";

/** The signed-in person's picture, or a person icon. Decoration: the name is given in words. */
function Avatar({ className }: { className: string }) {
  const { data: currentUser } = useCurrentUser();
  const photo = currentUser?.data?.photo_url;
  return photo
    ? <img src={photo} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
    : <span aria-hidden="true" className={`${className} shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300`}><User size={14} /></span>;
}

/** The signed-in person's name; it opens the account menu (wide screens). */
function AccountMenu() {
  const { t } = useTranslation();
  const { user: auth0User } = useAuth0();
  const { data: currentUser } = useCurrentUser();
  const { toGrade } = useMyAssignments();
  const inbox = useInboxSummary();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const user = currentUser?.data || auth0User;
  const pending = toGrade.length + (inbox.data?.total ?? 0);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      // The language menu handles its own Escape first.
      if (event.key === "Escape" && !event.defaultPrevented) { setOpen(false); button.current?.focus(); }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div ref={box} className="relative min-w-0"
      onBlur={(event) => { if (open && !box.current?.contains(event.relatedTarget as Node | null)) setOpen(false); }}>
      <button ref={button} type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full max-w-48 items-center gap-2 rounded-lg px-2 text-sm font-medium text-neutral-800 hover:bg-neutral-100 dark:text-neutral-100 dark:hover:bg-neutral-800">
        <Avatar className="flex size-8" />
        <span className="truncate">{user?.name || user?.email || t("sidebar.yourAccount")}</span>
        {pending > 0 && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary-600 dark:bg-primary-400" />}
        {toGrade.length > 0 && <span className="sr-only">, {t("site.account.assignmentCount", { count: toGrade.length })}</span>}
        {(inbox.data?.total ?? 0) > 0 && <span className="sr-only">, {t("site.account.inboxCount", { count: inbox.data?.total ?? 0 })}</span>}
      </button>
      {open && (
        <div id={id} className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-neutral-200 bg-white p-2 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
          <AccountLinks onChoose={() => setOpen(false)} itemClass={MENU_ITEM} />
        </div>
      )}
    </div>
  );
}

/** The phone and tablet menu: everything of the header and the footer. */
function MenuPanel({ onClose, returnFocus }: { onClose: () => void; returnFocus: () => void }) {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const { isAuthenticated } = useAuth0();
  const panel = useRef<HTMLDivElement>(null);
  const active = activeMenuItem(pathname, search);
  useEffect(() => {
    const focusable = () => Array.from(panel.current?.querySelectorAll<HTMLElement>(
      'a[href],button:not([disabled]),select,input,[tabindex="0"]',
    ) || []).filter((element) => element.getClientRects().length > 0);
    focusable()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const elements = focusable();
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("keydown", onKeyDown); returnFocus(); };
  }, [onClose, returnFocus]);
  return (
    <div className="fixed inset-0 z-50 xl:hidden">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div ref={panel} role="dialog" aria-modal="true" aria-label={t("site.header.menu")}
        className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col overflow-y-auto overscroll-contain bg-white p-4 shadow-xl dark:bg-neutral-900">
        <div className="mb-3 flex items-center justify-between">
          <Link to="/" onClick={onClose} aria-label={t("ui.sidebar.home")} aria-current={pathname === "/" ? "page" : undefined}
            className="flex min-h-11 items-center gap-2 rounded-lg pr-2 font-display text-lg font-bold">
            <img src="/logo.png" alt="" width="400" height="400" className="size-8 object-contain dark:invert" />
            BuddhistAI
          </Link>
          <button type="button" onClick={onClose} aria-label={t("common.close")}
            className="flex size-11 items-center justify-center rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {/* Who is signed in, at once, without scrolling. */}
        {isAuthenticated && <AccountHeader />}
        <nav aria-label={t("site.header.mainMenu")}>
          <ul className="space-y-0.5">
            {MENU.map(({ icon: Icon, ...item }) => (
              <li key={item.id}>
                <Link to={item.path} onClick={onClose} aria-current={active === item.id ? "page" : undefined}
                  className={`${MENU_ITEM} !items-start !gap-3 text-base ${item.id === "improve" ? `!text-saffron-800 dark:!text-saffron-300 ${GOLD}`
                    : "aria-[current=page]:bg-primary-50 aria-[current=page]:text-primary-800 dark:aria-[current=page]:bg-primary-900/30 dark:aria-[current=page]:text-primary-200"}`}>
                  <Icon size={20} aria-hidden="true" className={`mt-0.5 shrink-0 ${item.id === "improve" ? "" : "text-primary-700 dark:text-primary-300"}`} />
                  <span className="min-w-0">
                    <span className="block font-semibold">{t(item.label)}</span>
                    <span className="block text-sm font-normal text-neutral-600 dark:text-neutral-400">{t(item.hint)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link to="/report" onClick={onClose} aria-current={pathname === "/report" ? "page" : undefined}
          className={`mt-3 flex ${REPORT}`}>
          <AlertTriangle size={16} aria-hidden="true" />
          {t("site.header.report")}
        </Link>
        <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-neutral-700">
          <LanguageChoices />
        </div>
        <div className="mt-3 border-t border-neutral-200 pt-3 dark:border-neutral-700">
          {isAuthenticated
            ? <AccountLinks onChoose={onClose} itemClass={MENU_ITEM} header={false} />
            : <SignInButton className="w-full" />}
        </div>
        <nav aria-label={t("site.footer.label")} className="mt-4 border-t border-neutral-200 pt-3 dark:border-neutral-700">
          <ul className="grid grid-cols-2 gap-0.5">
            {FOOTER_LINKS.map((link) => (
              <li key={link.label}><FooterLink link={link} onClick={onClose} className={MENU_ITEM} /></li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}

/** The header of every page but the embedded ones. */
export default function TopNav() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const { isAuthenticated } = useAuth0();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const active = activeMenuItem(pathname, search);
  const close = useCallback(() => setOpen(false), []);
  const refocus = useCallback(() => menuButton.current?.focus(), []);
  useEffect(() => setOpen(false), [pathname]);
  return (
    <header className="shrink-0 border-b border-neutral-200 bg-white/95 dark:border-neutral-800 dark:bg-neutral-950/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-3 sm:px-5">
        <Link to="/" className="flex shrink-0 items-center gap-2 rounded-lg pr-2" aria-label={t("ui.sidebar.home")}>
          <img src="/logo.png" alt="" width="400" height="400" className="size-10 object-contain dark:invert" />
          {/* Below 360 px only the logo: the link keeps its name, and the globe and Menu keep their room. */}
          <span className="font-display text-lg font-bold tracking-tight text-neutral-900 max-[359px]:hidden dark:text-neutral-50">BuddhistAI</span>
        </Link>
        <nav aria-label={t("site.header.mainMenu")} className="hidden xl:block">
          <ul className="flex items-center gap-0.5">
            {MENU.map(({ icon: Icon, ...item }) => (
              <li key={item.id}>
                <Link to={item.path} aria-current={active === item.id ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-2.5 text-sm font-medium ${item.id === "improve" ? GOLD
                    : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 aria-[current=page]:bg-primary-50 aria-[current=page]:text-primary-800 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white dark:aria-[current=page]:bg-primary-900/30 dark:aria-[current=page]:text-primary-200"}`}>
                  <Icon size={17} aria-hidden="true" className="shrink-0" />
                  {t(item.label)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-1">
          <Link to="/report" aria-current={pathname === "/report" ? "page" : undefined}
            title={t("site.header.report")}
            className={`hidden whitespace-nowrap md:inline-flex ${REPORT}`}>
            <AlertTriangle size={16} aria-hidden="true" />
            {/* The Tibetan menu is long: beside it, only the icon shows. The words stay in the
                phone menu, on Home and on Improve AI. */}
            <span className="xl:[&:lang(bo)]:sr-only">{t("site.header.report")}</span>
          </Link>
          <LanguageMenu />
          <div data-account-slot className="hidden min-w-0 items-center gap-1 xl:flex">
            {isAuthenticated ? <AccountMenu /> : <SignInButton />}
          </div>
          <button ref={menuButton} type="button" onClick={() => setOpen(true)} aria-expanded={open}
            className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-sm font-medium text-neutral-800 hover:bg-neutral-100 sm:gap-2 sm:px-3 xl:hidden dark:text-neutral-100 dark:hover:bg-neutral-800">
            <Menu size={20} aria-hidden="true" />
            {t("site.header.menu")}
            {/* Signed in: the person's picture, where there is room for it (from 640 px). */}
            {isAuthenticated && <Avatar className="hidden size-6 sm:flex" />}
          </button>
        </div>
      </div>
      {open && <MenuPanel onClose={close} returnFocus={refocus} />}
    </header>
  );
}
