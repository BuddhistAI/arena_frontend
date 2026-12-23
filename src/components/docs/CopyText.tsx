import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formStyles } from "../studio/formUtils";

/** A text that a person copies and gives to their own AI. `label` is the
 *  translation key of the button; `shown` also shows the text itself. */
export default function CopyText({ text, label, shown = false }: { text: string; label: string; shown?: boolean }) {
  const { t } = useTranslation();
  const [state, setState] = useState<"" | "copied" | "failed">("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      window.setTimeout(() => setState(""), 3000);
    } catch {
      setState("failed");
    }
  };
  return (
    <div>
      {shown && (
        <p lang="en" className="mb-3 whitespace-pre-line rounded-lg border border-neutral-200 bg-neutral-100 p-4 text-sm leading-relaxed text-neutral-800 [overflow-wrap:anywhere] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">{text}</p>
      )}
      <button type="button" onClick={() => void copy()} className={shown ? formStyles.primary : formStyles.secondary}>
        {state === "copied" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        {state === "copied" ? t("site.common.copied") : t(label)}
      </button>
      <span role="status" className="sr-only">{state === "copied" ? t("site.common.copied") : ""}</span>
      {state === "failed" && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">{t("docsPage.forYourAi.copyFailed")}</p>}
    </div>
  );
}
