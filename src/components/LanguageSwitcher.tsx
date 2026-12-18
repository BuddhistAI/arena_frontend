import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { UI_LANGUAGES } from "../i18n/languages";

/** Picks the UI language; i18n/index.ts saves the choice for next time. */
export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { t, i18n } = useTranslation();
  const label = t("common.language");
  return (
    <label className="flex items-center gap-1.5 rounded-lg px-1 text-sm text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800" title={compact ? label : undefined}>
      {!compact && <Languages size={17} aria-hidden="true" />}
      <span className="sr-only">{label}</span>
      <select
        value={i18n.resolvedLanguage ?? i18n.language}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
        className="cursor-pointer appearance-none bg-transparent py-2 pr-1 text-neutral-700 outline-offset-2 dark:text-neutral-200"
      >
        {UI_LANGUAGES.map(({ code, nativeName, shortName }) => (
          <option key={code} value={code} lang={code} className="text-neutral-900">
            {compact ? shortName : nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}
