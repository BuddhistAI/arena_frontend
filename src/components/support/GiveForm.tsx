import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ExternalLink } from "lucide-react";
import { useAuth } from "../../auth/use-auth-hook";
import { communityApi, type GiftPurpose } from "../../api/community";
import { Field, FormFeedback, SubmitButton } from "../studio/FormUI";
import { formStyles, safeExternalUrl } from "../studio/formUtils";
import { DISCUSSIONS_URL } from "../navigation";
import { Honeypot } from "../Honeypot";
import { sendError } from "../formErrors";

const PURPOSES: { id: GiftPurpose; label: string; hint?: string }[] = [
  { id: "general", label: "site.give.general" },
  { id: "testing", label: "site.give.testing", hint: "site.give.testingHint" },
  { id: "graders", label: "site.give.graders", hint: "site.give.gradersHint" },
];

const radio = "flex min-h-11 cursor-pointer items-start gap-2 rounded-lg border border-neutral-300 px-3 py-2 text-sm has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50 dark:border-neutral-600 dark:has-[:checked]:border-primary-400 dark:has-[:checked]:bg-primary-900/30";

/**
 * Give by card: the donor states a wish and gets a reference, then pays on
 * the payment page (a Stripe payment link of WeBuddhist). The team matches
 * the payment to the reference by hand.
 */
export default function GiveForm() {
  const { t, i18n } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [params] = useSearchParams();
  const fund = params.get("fund");
  const [purpose, setPurpose] = useState<GiftPurpose>(fund === "testing" || fund === "graders" ? fund : "general");
  const [showName, setShowName] = useState(false);
  const mutation = useMutation({
    mutationFn: (request: Parameters<typeof communityApi.startGift>[0]) => communityApi.startGift(request, isAuthenticated),
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim() || undefined;
    mutation.mutate({
      purpose,
      show_name: showName,
      display_name: showName ? text("display_name") : undefined,
      email: text("email"),
      ui_language: i18n.resolvedLanguage ?? i18n.language,
      leave_empty: text("leave_empty"),
    });
  };
  const paymentUrl = safeExternalUrl(mutation.data?.payment_url);
  return (
    <section id="give" aria-labelledby="give-title" className={`${formStyles.card} mb-6 scroll-mt-6`}>
      <h2 id="give-title" className="text-xl font-semibold">{t("site.give.title")}</h2>
      {mutation.isSuccess && paymentUrl ? (
        <div role="status" className="mt-4 space-y-3 text-sm leading-6">
          <p className="text-base font-medium">{t("site.give.saved", { reference: mutation.data.reference })}</p>
          <a href={paymentUrl} target="_blank" rel="noopener noreferrer" className={formStyles.primary}>
            {t("site.give.openPayment")}
            <ExternalLink className="size-4" aria-hidden />
          </a>
          <p>{t("site.give.afterPay")}</p>
          <p>
            {t("site.give.changeName")}{" "}
            <a href={DISCUSSIONS_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-primary-700 underline dark:text-primary-300">
              {t("site.footer.discussions")}
            </a>
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-5">
          <fieldset>
            <legend className={formStyles.label}>{t("site.give.purpose")}</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {PURPOSES.map((item) => (
                <label key={item.id} className={radio}>
                  <input type="radio" name="purpose" value={item.id} checked={purpose === item.id}
                    onChange={() => setPurpose(item.id)} className="mt-1 size-4 shrink-0 accent-primary-600" />
                  <span>
                    <span className="block font-medium">{t(item.label)}</span>
                    {item.hint && <span className="block text-neutral-600 dark:text-neutral-400">{t(item.hint)}</span>}
                  </span>
                </label>
              ))}
            </div>
            <p className={formStyles.hint}>{t("site.give.wish")}</p>
          </fieldset>
          <fieldset>
            <legend className={formStyles.label}>{t("site.give.recognition")}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className={radio}>
                <input type="radio" name="show_name" checked={!showName} onChange={() => setShowName(false)} className="mt-1 size-4 shrink-0 accent-primary-600" />
                {t("site.give.anonymous")}
              </label>
              <label className={radio}>
                <input type="radio" name="show_name" checked={showName} onChange={() => setShowName(true)} className="mt-1 size-4 shrink-0 accent-primary-600" />
                {t("site.give.named")}
              </label>
            </div>
            {showName && (
              <div className="mt-3">
                <Field label={t("site.give.nameToShow")} htmlFor="give-name">
                  <input id="give-name" name="display_name" required maxLength={120} autoComplete="name" className={formStyles.input} />
                </Field>
              </div>
            )}
            <p className={formStyles.hint}>{t("site.give.nameCheck")}</p>
          </fieldset>
          <Field label={t("site.give.email")} htmlFor="give-email" hint={t("site.give.emailHint")}>
            <input id="give-email" name="email" type="email" autoComplete="email" maxLength={320} className={formStyles.input} />
          </Field>
          <Honeypot />
          <p className="rounded-lg bg-neutral-50 p-3 text-sm leading-6 text-neutral-700 dark:bg-neutral-800/60 dark:text-neutral-300">
            {t("site.give.payment")}{" "}
            <Link to="/partners" className="font-medium text-primary-700 underline dark:text-primary-300">{t("site.give.partner")}</Link>
          </p>
          <FormFeedback error={mutation.error && sendError(mutation.error, t, "site.give.notSaved", "site.give.tooMany")} />
          <SubmitButton pending={mutation.isPending}>{mutation.isPending ? t("site.common.sending") : t("site.give.continue")}</SubmitButton>
        </form>
      )}
      <p className="mt-5 border-t border-neutral-200 pt-4 text-sm leading-6 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400">
        {t("site.give.other")}
      </p>
    </section>
  );
}
