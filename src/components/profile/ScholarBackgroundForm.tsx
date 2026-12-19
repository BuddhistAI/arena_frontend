import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { GraduationCap, Plus, X } from "lucide-react";
import { useMyBackground, useSaveMyBackground } from "../../hooks/useUsers";
import { usePlatformOptions } from "../../hooks/usePlatform";
import { ContextTagPicker } from "../platform/PlatformUI";
import { FormFeedback, SubmitButton } from "../studio/FormUI";
import { errorText, formStyles } from "../studio/formUtils";
import {
  BACKGROUNDS,
  DEGREE_SUGGESTIONS,
  INSTITUTIONS,
  LEVELS,
  SCHOLAR_LANGUAGES,
  TRADITIONS,
  type Education,
  type ScholarBackground,
  type ScholarLanguage,
} from "../../types/scholar";

const blankSchool: Education = { institution_type: null, name: "", tradition: null, degree: null };

/** The profile's "Scholarly background" section: loads, edits and saves it. */
export default function ScholarBackgroundForm() {
  const { t } = useTranslation();
  const background = useMyBackground();
  return (
    <section className={formStyles.card} aria-labelledby="scholar-title">
      <h2 id="scholar-title" className="flex items-center gap-2 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
        <GraduationCap className="size-5" aria-hidden />
        {t("scholar.title")}
      </h2>
      <p className={formStyles.hint}>{t("scholar.intro")}</p>
      {background.isPending ? (
        <p className="mt-4 text-sm text-neutral-500">{t("scholar.loading")}</p>
      ) : background.isError ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">{t("scholar.loadFailed")}</p>
          <button type="button" className={formStyles.secondary} onClick={() => void background.refetch()}>
            {t("scholar.retry")}
          </button>
        </div>
      ) : (
        <Editor saved={background.data} />
      )}
    </section>
  );
}

function Editor({ saved }: { saved: ScholarBackground }) {
  const { t } = useTranslation();
  const id = useId();
  const save = useSaveMyBackground();
  const options = usePlatformOptions();
  const [draft, setDraft] = useState<ScholarBackground>(saved);
  const [missingName, setMissingName] = useState(false);
  const changed = JSON.stringify(draft) !== JSON.stringify(saved);
  const set = (change: Partial<ScholarBackground>) => {
    setDraft((current) => ({ ...current, ...change }));
    save.reset();
  };
  const setSchool = (index: number, change: Partial<Education>) => {
    set({ education: draft.education.map((school, at) => (at === index ? { ...school, ...change } : school)) });
    if (change.name?.trim()) setMissingName(false);
  };
  const unusedLanguages = SCHOLAR_LANGUAGES.filter((code) => !draft.languages.some((item) => item.language === code));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // A school left wholly empty is dropped; one with only its name missing is not.
    const education = draft.education.filter(
      (school) => school.name.trim() || school.institution_type || school.tradition || school.degree?.trim(),
    );
    if (education.some((school) => !school.name.trim())) {
      setMissingName(true);
      return;
    }
    setMissingName(false);
    save.mutate(
      { ...draft, education, title: draft.title?.trim() || null },
      { onSuccess: (result) => setDraft(result) },
    );
  };

  return (
    <form className="mt-5 space-y-7" onSubmit={submit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-background`} className={formStyles.label}>{t("scholar.backgroundLabel")}</label>
          <select
            id={`${id}-background`}
            className={formStyles.input}
            value={draft.background ?? ""}
            onChange={(event) => set({ background: (event.target.value || null) as ScholarBackground["background"] })}
          >
            <option value="">{t("scholar.notSet")}</option>
            {BACKGROUNDS.map((value) => (
              <option key={value} value={value}>{t(`scholar.backgrounds.${value}`)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-title`} className={formStyles.label}>{t("scholar.titleLabel")}</label>
          <input
            id={`${id}-title`}
            className={formStyles.input}
            maxLength={40}
            value={draft.title ?? ""}
            onChange={(event) => set({ title: event.target.value })}
            aria-describedby={`${id}-title-hint`}
          />
          <p id={`${id}-title-hint`} className={formStyles.hint}>{t("scholar.titleHint")}</p>
        </div>
      </div>

      <fieldset>
        <legend className="text-base font-semibold text-neutral-900 dark:text-neutral-100">{t("scholar.education.title")}</legend>
        <p className={formStyles.hint}>{t("scholar.education.hint")}</p>
        <datalist id={`${id}-degrees`}>
          {DEGREE_SUGGESTIONS.map((degree) => <option key={degree} value={degree} />)}
        </datalist>
        <ol className="mt-3 space-y-3">
          {draft.education.map((school, index) => {
            const label = school.name.trim() || t("scholar.education.school", { number: index + 1 });
            const nameMissing = missingName && !school.name.trim();
            return (
              <li key={index} className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-700">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{label}</p>
                  <button
                    type="button"
                    className={formStyles.quiet}
                    aria-label={t("scholar.education.removeLabel", { name: label })}
                    onClick={() => set({ education: draft.education.filter((_, at) => at !== index) })}
                  >
                    <X className="size-4" aria-hidden />
                    {t("scholar.remove")}
                  </button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${id}-name-${index}`} className={formStyles.label}>{t("scholar.education.name")}</label>
                    <input
                      id={`${id}-name-${index}`}
                      className={formStyles.input}
                      maxLength={120}
                      placeholder={t("scholar.education.namePlaceholder")}
                      value={school.name}
                      aria-invalid={nameMissing || undefined}
                      onChange={(event) => setSchool(index, { name: event.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${id}-type-${index}`} className={formStyles.label}>{t("scholar.education.type")}</label>
                    <select
                      id={`${id}-type-${index}`}
                      className={formStyles.input}
                      value={school.institution_type ?? ""}
                      onChange={(event) => setSchool(index, { institution_type: (event.target.value || null) as Education["institution_type"] })}
                    >
                      <option value="">{t("scholar.notSet")}</option>
                      {INSTITUTIONS.map((value) => (
                        <option key={value} value={value}>{t(`scholar.institutions.${value}`)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`${id}-tradition-${index}`} className={formStyles.label}>{t("scholar.education.tradition")}</label>
                    <select
                      id={`${id}-tradition-${index}`}
                      className={formStyles.input}
                      value={school.tradition ?? ""}
                      onChange={(event) => setSchool(index, { tradition: (event.target.value || null) as Education["tradition"] })}
                    >
                      <option value="">{t("scholar.notSet")}</option>
                      {TRADITIONS.map((value) => (
                        <option key={value} value={value}>{t(`scholar.traditions.${value}`)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`${id}-degree-${index}`} className={formStyles.label}>{t("scholar.education.degree")}</label>
                    <input
                      id={`${id}-degree-${index}`}
                      className={formStyles.input}
                      maxLength={80}
                      list={`${id}-degrees`}
                      value={school.degree ?? ""}
                      onChange={(event) => setSchool(index, { degree: event.target.value })}
                      aria-describedby={`${id}-degree-hint-${index}`}
                    />
                    <p id={`${id}-degree-hint-${index}`} className={formStyles.hint}>{t("scholar.education.degreeHint")}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        {draft.education.length < 10 && (
          <button
            type="button"
            className={`${formStyles.secondary} mt-3`}
            onClick={() => set({ education: [...draft.education, { ...blankSchool }] })}
          >
            <Plus className="size-4" aria-hidden />
            {t("scholar.education.add")}
          </button>
        )}
      </fieldset>

      <fieldset>
        <legend className="text-base font-semibold text-neutral-900 dark:text-neutral-100">{t("scholar.languages.title")}</legend>
        <p className={formStyles.hint}>{t("scholar.languages.hint")}</p>
        <ul className="mt-3 space-y-2">
          {draft.languages.map((item, index) => {
            const name = t(`scholar.languageNames.${item.language}`);
            return (
              <li key={item.language} className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={t("scholar.languages.language")}
                  className={`${formStyles.input} sm:w-56`}
                  value={item.language}
                  onChange={(event) => set({
                    languages: draft.languages.map((entry, at) =>
                      at === index ? { ...entry, language: event.target.value as ScholarLanguage } : entry),
                  })}
                >
                  {[item.language, ...unusedLanguages].map((code) => (
                    <option key={code} value={code}>{t(`scholar.languageNames.${code}`)}</option>
                  ))}
                </select>
                <select
                  aria-label={t("scholar.languages.levelOf", { language: name })}
                  className={`${formStyles.input} sm:w-44`}
                  value={item.level}
                  onChange={(event) => set({
                    languages: draft.languages.map((entry, at) =>
                      at === index ? { ...entry, level: event.target.value as typeof entry.level } : entry),
                  })}
                >
                  {LEVELS.map((level) => (
                    <option key={level} value={level}>{t(`scholar.levels.${level}`)}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className={formStyles.quiet}
                  aria-label={t("scholar.languages.removeLabel", { language: name })}
                  onClick={() => set({ languages: draft.languages.filter((_, at) => at !== index) })}
                >
                  <X className="size-4" aria-hidden />
                  {t("scholar.remove")}
                </button>
              </li>
            );
          })}
        </ul>
        {unusedLanguages.length > 0 && (
          <button
            type="button"
            className={`${formStyles.secondary} mt-3`}
            onClick={() => set({ languages: [...draft.languages, { language: unusedLanguages[0], level: "read" }] })}
          >
            <Plus className="size-4" aria-hidden />
            {t("scholar.languages.add")}
          </button>
        )}
      </fieldset>

      <div>
        <ContextTagPicker
          label={t("scholar.expertise.title")}
          value={draft.expertise}
          options={options.data?.tags || []}
          onChange={(expertise) => set({ expertise: expertise.slice(0, 20) })}
          allowCustom
        />
        <p className={formStyles.hint}>{t("scholar.expertise.hint")}</p>
      </div>

      <div className="flex items-start gap-3 rounded-lg bg-neutral-50 p-3.5 dark:bg-neutral-800">
        <input
          id={`${id}-public`}
          type="checkbox"
          className="mt-1 size-4 shrink-0 accent-primary-600"
          checked={draft.public}
          onChange={(event) => set({ public: event.target.checked })}
          aria-describedby={`${id}-public-hint`}
        />
        <div>
          <label htmlFor={`${id}-public`} className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
            {t("scholar.share.label")}
          </label>
          <p id={`${id}-public-hint`} className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
            {t("scholar.share.hint")}
          </p>
        </div>
      </div>

      {(missingName || save.isError || save.isSuccess) && (
        <FormFeedback
          error={missingName ? new Error(t("scholar.education.nameNeeded")) : save.isError ? new Error(t("scholar.failed", { error: errorText(save.error) })) : undefined}
          success={save.isSuccess && !changed ? t("scholar.saved") : undefined}
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending={save.isPending} disabled={!changed}>
          {save.isPending ? t("scholar.saving") : t("scholar.save")}
        </SubmitButton>
        {changed && !save.isPending && (
          <span className="text-sm text-neutral-500 dark:text-neutral-400">{t("scholar.unsaved")}</span>
        )}
      </div>
    </form>
  );
}
