import type { ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  LoaderCircle,
  LogIn,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/use-auth-hook";
import { formStyles } from "./formUtils";

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className={formStyles.label}>
        {label}
      </label>
      {children}
      {hint && <p className={formStyles.hint}>{hint}</p>}
    </div>
  );
}

export function FormFeedback({
  error,
  success,
}: {
  error?: unknown;
  success?: ReactNode;
}) {
  if (error)
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm leading-6 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
      >
        <AlertCircle className="mt-1 size-4 shrink-0" aria-hidden />
        <span>{error instanceof Error ? error.message : String(error)}</span>
      </div>
    );
  if (success)
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-lg border border-green-200 bg-green-50 p-3.5 text-sm leading-6 text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
      >
        <CheckCircle2 className="mt-1 size-4 shrink-0" aria-hidden />
        <span>{success}</span>
      </div>
    );
  return null;
}

export function SubmitButton({
  pending,
  children,
  disabled,
}: {
  pending: boolean;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={formStyles.primary}
    >
      {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

// The actions callers name, as keys of studioSetup.signIn.
const SIGN_IN_ACTIONS: Record<string, string> = {
  contribute: "contribute",
  "offer support": "offerSupport",
  "create an evaluation": "createEvaluation",
  "compare your Claude": "comparePersonal",
  "share a workflow": "shareWorkflow",
  "suggest a resource": "suggestResource",
};

/** `action` is a phrase already translated into the UI language, put into
 *  "Sign in to {{action}}" (studioSetup.signIn.other); the English phrases of
 *  SIGN_IN_ACTIONS get a whole translated heading instead. `title`, if
 *  given, is the whole heading, already translated. */
export function SignInNotice({ action = "contribute", title }: { action?: string; title?: string }) {
  const { login } = useAuth();
  const { t } = useTranslation();
  const known = Object.hasOwn(SIGN_IN_ACTIONS, action) ? SIGN_IN_ACTIONS[action] : null;
  return (
    <div
      className={`${formStyles.card} flex flex-wrap items-center justify-between gap-4`}
    >
      <div>
        <h2 className="font-semibold text-neutral-900 dark:text-neutral-100">
          {title ?? (known ? t(`studioSetup.signIn.${known}`) : t("studioSetup.signIn.other", { action }))}
        </h2>
      </div>
      <button
        type="button"
        onClick={() => login(false)}
        className={formStyles.primary}
      >
        <LogIn className="size-4" aria-hidden />
        {t("studioSetup.signIn.button")}
      </button>
    </div>
  );
}

export function SelectedFile({
  file,
  onRemove,
}: {
  file: File;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2.5 dark:border-neutral-700 dark:bg-neutral-800">
      <FileText className="size-5 shrink-0 text-neutral-500" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="break-all text-sm font-medium text-neutral-800 dark:text-neutral-100">
          {file.name}
        </p>
        <p className="text-xs text-neutral-500">
          {file.size < 1048576
            ? t("studioSetup.file.kilobytes", { size: Math.max(1, Math.round(file.size / 1024)) })
            : t("studioSetup.file.megabytes", { size: (file.size / 1048576).toFixed(1) })}
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("studioSetup.file.remove", { name: file.name })}
        className="rounded-md p-2 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-700"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

export function BackToStudio() {
  const { t } = useTranslation();
  return (
    <Link to="/studio" className={`${formStyles.quiet} -ml-3`}>
      {t("studioSetup.backToStudio")}
    </Link>
  );
}
