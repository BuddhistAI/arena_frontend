import { AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ui } from "./styles";

/** A failed load, said once and the same way everywhere, with a way to retry. */
export function ErrorNotice({ title, message, onRetry, className = "" }: {
  title: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <div role="alert" className={`${ui.card} flex flex-col gap-3 p-6 sm:flex-row sm:items-center ${className}`}>
      <AlertCircle className="shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold text-neutral-900 dark:text-neutral-100">{title}</h2>
        {message && <p className={`${ui.muted} mt-1`}>{message}</p>}
      </div>
      {onRetry && (
        <button type="button" className={ui.secondary} onClick={onRetry}>
          {t("platform.state.tryAgain")}
        </button>
      )}
    </div>
  );
}
