import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formStyles } from "../studio/formUtils";

/** A prompt that a person gives to their own AI assistant, so it helps them
 *  write a post for the Share form, one labelled part for each field. */
export function PreparePostWithAI() {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const prompt = t("site.whatWorks.prompt");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <details className={formStyles.card}>
      <summary className="cursor-pointer font-semibold">{t("site.whatWorks.prepare")}</summary>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm leading-6">
        <li>{t("site.whatWorks.step1")}</li>
        <li>{t("site.whatWorks.step2")}</li>
        <li>{t("site.whatWorks.step3")}</li>
      </ol>
      <label htmlFor="prepare-prompt" className={`${formStyles.label} mt-4`}>{t("site.whatWorks.promptLabel")}</label>
      <textarea id="prepare-prompt" readOnly value={prompt} rows={10}
        className={`${formStyles.input} font-mono text-sm`} />
      <button type="button" onClick={() => void copy()} className={`${formStyles.secondary} mt-3`}>
        {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        {copied ? t("site.common.copied") : t("site.whatWorks.copyPrompt")}
      </button>
      <span role="status" className="sr-only">{copied ? t("site.common.copied") : ""}</span>
    </details>
  );
}
