import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { platformApi } from "../../api/platform";
import { findUiLanguage, UI_LANGUAGES } from "../../i18n/languages";
import type { TermKind, TermNames } from "../../types/platform";
import { chineseConverters, filledNames } from "../platform/termNames";
import { formStyles } from "./formUtils";

const CHINESE: Record<string, string> = { "zh-Hans": "zh-Hant", "zh-Hant": "zh-Hans" };

const without = (record: Record<string, string>, key: string) =>
  Object.fromEntries(Object.entries(record).filter(([code]) => code !== key));

/** The name of a task or tag in each UI language: ``primary`` first, the
 * others behind a disclosure unless ``allOpen``. Typing one Chinese script
 * fills the other while that one is empty or was filled this way. */
export function TermNamesFields({
  value,
  onChange,
  primary,
  label,
  required = false,
  autoFocus = false,
  allOpen = false,
  describedBy,
  placeholder,
  disabled = false,
}: {
  value: TermNames;
  onChange: (names: TermNames) => void;
  primary: string;
  label: string;
  required?: boolean;
  autoFocus?: boolean;
  allOpen?: boolean;
  describedBy?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const id = useId();
  const latest = useRef(value);
  latest.current = value;
  // Fields filled by conversion, until someone types in them.
  const [converted, setConverted] = useState<Record<string, string>>({});
  const others = UI_LANGUAGES.filter((language) => language.code !== primary);
  const filled = others.filter((language) => value[language.code]?.trim()).length;
  const [open, setOpen] = useState(allOpen || filled > 0);

  function change(code: string, text: string) {
    const next = { ...latest.current, [code]: text };
    onChange(next);
    setConverted((previous) => without(previous, code));
    const other = CHINESE[code];
    if (!other || (latest.current[other]?.trim() && !converted[other])) return;
    void chineseConverters().then(({ toTraditional, toSimplified }) => {
      const current = latest.current;
      if (current[code] !== text) return;
      const result = text.trim() ? (code === "zh-Hans" ? toTraditional : toSimplified)(text) : "";
      onChange({ ...current, [other]: result });
      setConverted((previous) => (result ? { ...previous, [other]: code } : without(previous, other)));
    });
  }

  function field(code: string, fieldLabel: string, isPrimary: boolean) {
    const language = findUiLanguage(code);
    const from = converted[code];
    return (
      <div key={code}>
        <label htmlFor={`${id}-${code}`} className="mb-1 block text-sm font-medium">
          {fieldLabel}
        </label>
        <input
          id={`${id}-${code}`}
          lang={code}
          value={value[code] ?? ""}
          onChange={(event) => change(code, event.target.value)}
          required={isPrimary && required}
          autoFocus={isPrimary && autoFocus}
          maxLength={80}
          disabled={disabled}
          placeholder={isPrimary ? placeholder : undefined}
          aria-describedby={[isPrimary ? describedBy : undefined, from ? `${id}-${code}-converted` : undefined].filter(Boolean).join(" ") || undefined}
          className={`${formStyles.input} ${language?.fontClass ?? ""}`}
        />
        {from && (
          <p id={`${id}-${code}-converted`} className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
            {t("studioSetup.terms.converted", { language: findUiLanguage(from)?.nativeName })}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {field(primary, label, true)}
      {allOpen ? (
        <div className="space-y-2">{others.map((language) => field(language.code, language.nativeName, false))}</div>
      ) : (
        <div>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-others`}
            onClick={() => setOpen(!open)}
            className="text-sm font-medium text-primary-700 hover:underline dark:text-primary-300"
          >
            {t("studioSetup.terms.otherLanguages")}{" "}
            <span className="font-normal text-neutral-600 dark:text-neutral-400">
              {t("studioSetup.terms.added", { count: filled, total: others.length })}
            </span>
          </button>
          {open && (
            <div id={`${id}-others`} className="mt-2 space-y-2 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
              <p className="text-xs text-neutral-600 dark:text-neutral-400">{t("studioSetup.terms.otherLanguagesHint")}</p>
              {others.map((language) => field(language.code, language.nativeName, false))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Change the names of a task or tag that exists, for its creator or an admin. */
export function TermNamesEditor({
  kind,
  termKey,
  names,
  onDone,
}: {
  kind: TermKind;
  termKey: string;
  names: TermNames;
  onDone?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<TermNames>(names);
  const [saved, setSaved] = useState(false);
  const primary = names[i18n.language] !== undefined || !Object.keys(names).length ? i18n.language : Object.keys(names)[0];
  const save = useMutation({
    mutationFn: () => platformApi.updateTerm(kind, termKey, filledNames(draft)),
    onSuccess: () => {
      setSaved(true);
      void queryClient.invalidateQueries({ queryKey: ["platform"] });
      onDone?.();
    },
  });
  useEffect(() => setSaved(false), [draft]);
  const empty = !Object.keys(filledNames(draft)).length;
  return (
    <div className="space-y-3">
      <TermNamesFields
        value={draft}
        onChange={setDraft}
        primary={primary}
        label={findUiLanguage(primary)?.nativeName ?? primary}
        allOpen
        disabled={save.isPending}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={save.isPending || empty}
          onClick={() => save.mutate()}
          className={formStyles.secondary}
        >
          {save.isPending ? t("studioSetup.terms.saving") : t("studioSetup.terms.save")}
        </button>
        <span role="status" className="text-sm text-neutral-600 dark:text-neutral-400">
          {saved ? t("studioSetup.terms.saved") : empty ? t("studioSetup.terms.needOne") : ""}
        </span>
        {save.isError && (
          <span role="alert" className="text-sm text-red-600 dark:text-red-400">
            {save.error instanceof Error ? save.error.message : t("studioSetup.terms.failed")}
          </span>
        )}
      </div>
    </div>
  );
}
