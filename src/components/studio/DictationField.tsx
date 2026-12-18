import { useEffect, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { Mic, Square } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useDictation } from "../../hooks/useDictation";
import { formStyles } from "./formUtils";

/** A labelled text field that can also be filled by speaking. */
export default function DictationField({
  label,
  htmlFor,
  onChange,
  maxLength,
  disabled = false,
  children,
}: {
  label: string;
  htmlFor: string;
  /** Spoken phrases are added after the text already in the field. */
  onChange: Dispatch<SetStateAction<string>>;
  maxLength: number;
  disabled?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { supported, listening, interim, error, start, stop } = useDictation((spoken) => {
    const text = spoken.trim();
    if (text)
      onChange((value) =>
        `${value}${value && !/\s$/.test(value) ? " " : ""}${text}`.slice(0, maxLength),
      );
  });
  useEffect(() => {
    if (disabled && listening) stop();
  });
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
          {label}
        </label>
        {supported && !disabled && (
          <button
            type="button"
            onClick={listening ? stop : start}
            aria-label={t(listening ? "studio.dictation.stopLabel" : "studio.dictation.startLabel", { label })}
            title={t("studio.dictation.privacy")}
            className={`inline-flex items-center gap-1 rounded text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${listening ? "text-red-600 dark:text-red-400" : "text-primary-700 dark:text-primary-300"}`}
          >
            {listening ? <Square className="size-3.5 fill-current" aria-hidden /> : <Mic className="size-3.5" aria-hidden />}
            {listening ? t("studio.dictation.stop") : t("studio.dictation.start")}
          </button>
        )}
      </div>
      {children}
      {listening && (
        <p role="status" className={formStyles.hint}>
          {interim || t("studio.dictation.listening")}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
