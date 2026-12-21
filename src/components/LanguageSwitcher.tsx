import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, Globe, Monitor, Moon, Sun, SunMoon, type LucideIcon } from "lucide-react";
import { UI_LANGUAGES, findUiLanguage, type UiLanguage } from "../i18n/languages";
import { THEMES, useTheme, type Theme } from "../hooks/useTheme";

const THEME_ICON: Record<Theme, LucideIcon> = { system: Monitor, light: Sun, dark: Moon };

/** The language and appearance now in use, and how to change them. i18n/index.ts saves the language. */
function useChoices() {
  const { i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const code = i18n.resolvedLanguage ?? i18n.language;
  const current = findUiLanguage(code) ?? UI_LANGUAGES[0];
  const setLanguage = (next: string) => { void i18n.changeLanguage(next); };
  return { current, theme, setLanguage, setTheme };
}

/** A language's name in its own script, with its own font, whatever the page language. */
function NativeName({ language, short = false, className = "" }: { language: UiLanguage; short?: boolean; className?: string }) {
  return (
    <span lang={language.code} className={`${language.fontClass ?? ""} ${className}`}>
      {short ? language.shortName : language.nativeName}
    </span>
  );
}

const ITEM = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left text-sm text-neutral-800 outline-offset-[-2px] hover:bg-neutral-100 focus-visible:bg-neutral-100 dark:text-neutral-100 dark:hover:bg-neutral-800 dark:focus-visible:bg-neutral-800";
// Group names get an icon: capitals and spacing mean nothing in Tibetan or Chinese.
const LABEL = "flex items-center gap-1.5 font-semibold text-neutral-500 dark:text-neutral-400";
// Capitals and letter spacing do nothing in Tibetan: a larger size instead.
const labelSize = (code: string) => (code === "bo" ? "text-sm" : "text-xs uppercase tracking-wide");

/**
 * The header button with a globe: it opens one small menu with the
 * languages and the appearance (Same as device, Light, Dark).
 */
export default function LanguageMenu() {
  const { t } = useTranslation();
  const { current, theme, setLanguage, setTheme } = useChoices();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();
  const title = t("site.header.languageAppearance");

  const items = () => Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? []);
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    // Start on the language in use, so Enter keeps it and arrows move from it.
    menu.current?.querySelector<HTMLElement>('[role="menuitemradio"][aria-checked="true"]')?.focus();
    const onDown = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const onMenuKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => { event.preventDefault(); list[(to + list.length) % list.length]?.focus(); };
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(list.length - 1);
    else if (event.key === "Escape") { event.preventDefault(); close(true); }
    // Tab leaves the menu: focus goes back to the button first, so the browser moves on from there.
    else if (event.key === "Tab") { button.current?.focus(); setOpen(false); }
  };

  const choose = (apply: () => void) => { apply(); close(true); };

  return (
    <div ref={box} className="relative">
      <button ref={button} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined}
        aria-label={`${title}: ${current.nativeName}${current.shortName !== current.nativeName ? ` (${current.shortName})` : ""}`} title={title}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => { if (event.key === "ArrowDown" && !open) { event.preventDefault(); setOpen(true); } }}
        className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg px-1.5 text-sm font-medium text-neutral-700 sm:gap-1.5 sm:px-2 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800">
        <Globe size={18} aria-hidden="true" className="shrink-0" />
        <NativeName language={current} short className="max-[359px]:hidden xl:hidden" />
        <NativeName language={current} className="hidden whitespace-nowrap xl:inline" />
        <ChevronDown size={14} aria-hidden="true" className={`hidden shrink-0 transition-transform sm:block ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div ref={menu} id={id} role="menu" aria-label={title} onKeyDown={onMenuKey}
          className="fixed inset-x-3 top-[4.5rem] z-50 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border border-neutral-200 bg-white p-2 shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-64 dark:border-neutral-700 dark:bg-neutral-900">
          <div role="group" aria-labelledby={`${id}-language`}>
            <p id={`${id}-language`} className={`${LABEL} ${labelSize(current.code)} px-3 pb-1 pt-2`}><Globe size={13} aria-hidden="true" />{t("settings.language")}</p>
            {UI_LANGUAGES.map((language) => {
              const checked = language.code === current.code;
              return (
                <button key={language.code} type="button" role="menuitemradio" aria-checked={checked} tabIndex={-1}
                  onClick={() => choose(() => setLanguage(language.code))} className={ITEM}>
                  <span className="min-w-0 flex-1">
                    <NativeName language={language} className="block font-medium" />
                    {language.englishName !== language.nativeName && (
                      <span lang="en" className="block text-xs text-neutral-500 dark:text-neutral-400">{language.englishName}</span>
                    )}
                  </span>
                  {checked && <Check size={16} aria-hidden="true" className="shrink-0 text-primary-700 dark:text-primary-300" />}
                </button>
              );
            })}
          </div>
          <div role="group" aria-labelledby={`${id}-appearance`} className="mt-1 border-t border-neutral-200 pt-1 dark:border-neutral-700">
            <p id={`${id}-appearance`} className={`${LABEL} ${labelSize(current.code)} px-3 pb-1 pt-2`}><SunMoon size={13} aria-hidden="true" />{t("settings.appearance")}</p>
            {THEMES.map((choice) => {
              const Icon = THEME_ICON[choice];
              const checked = choice === theme;
              return (
                <button key={choice} type="button" role="menuitemradio" aria-checked={checked} tabIndex={-1}
                  onClick={() => choose(() => setTheme(choice))} className={ITEM}>
                  <Icon size={16} aria-hidden="true" className="shrink-0 text-neutral-500 dark:text-neutral-400" />
                  <span className="flex-1">{t(`settings.${choice}`)}</span>
                  {checked && <Check size={16} aria-hidden="true" className="shrink-0 text-primary-700 dark:text-primary-300" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const CHOICE = "flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium border-neutral-300 text-neutral-800 hover:bg-neutral-100 aria-[pressed=true]:border-primary-600 aria-[pressed=true]:bg-primary-50 aria-[pressed=true]:text-primary-800 dark:border-neutral-600 dark:text-neutral-100 dark:hover:bg-neutral-800 dark:aria-[pressed=true]:border-primary-400 dark:aria-[pressed=true]:bg-primary-900/30 dark:aria-[pressed=true]:text-primary-200";

/** The same choices as buttons, for the phone menu. */
export function LanguageChoices() {
  const { t } = useTranslation();
  const { current, theme, setLanguage, setTheme } = useChoices();
  const id = useId();
  return (
    <div className="space-y-3">
      <div role="group" aria-labelledby={`${id}-language`}>
        <p id={`${id}-language`} className={`${LABEL} ${labelSize(current.code)} mb-1.5`}>
          <Globe size={13} aria-hidden="true" />{t("settings.language")}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {UI_LANGUAGES.map((language) => (
            <button key={language.code} type="button" aria-pressed={language.code === current.code}
              onClick={() => setLanguage(language.code)} className={`${CHOICE} flex-col !gap-0`}>
              <NativeName language={language} />
              {language.englishName !== language.nativeName && (
                <span lang="en" className="text-xs font-normal text-neutral-500 dark:text-neutral-400">{language.englishName}</span>
              )}
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-labelledby={`${id}-appearance`}>
        <p id={`${id}-appearance`} className={`${LABEL} ${labelSize(current.code)} mb-1.5`}>
          <SunMoon size={13} aria-hidden="true" />{t("settings.appearance")}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map((choice) => {
            const Icon = THEME_ICON[choice];
            return (
              <button key={choice} type="button" aria-pressed={choice === theme} onClick={() => setTheme(choice)} className={`${CHOICE} flex-col !gap-0.5 !px-1 text-center`}>
                <Icon size={16} aria-hidden="true" className="shrink-0" />
                {/* Tibetan stacks need more than 12 px. */}
                <span className={`${current.code === "bo" ? "text-sm" : "text-xs"} leading-tight`}>{t(`settings.${choice}`)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
