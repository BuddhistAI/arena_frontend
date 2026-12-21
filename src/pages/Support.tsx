import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Heart, X } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/use-auth-hook";
import { contributionsApi } from "../api/contributions";
import { useCurrentUser } from "../hooks/useUsers";
import { useSupportSummary } from "../hooks/useCommunity";
import GiveForm from "../components/support/GiveForm";
import type { FundingSummary } from "../types/contributions";
import {
  PlatformPage,
  PageHeading,
  QueryState,
} from "../components/platform/PlatformUI";
import {
  Field,
  FormFeedback,
  SignInNotice,
  SubmitButton,
} from "../components/studio/FormUI";
import {
  formStyles,
  formatDate,
  money,
  safeExternalUrl,
} from "../components/studio/formUtils";

const FOCUS_OPTIONS = [
  ["General evaluation fund", "support.form.focusOptions.general"],
  ["Translation evaluations", "support.form.focusOptions.translation"],
  ["Buddhist knowledge evaluations", "support.form.focusOptions.buddhistKnowledge"],
  ["OCR and transcription evaluations", "support.form.focusOptions.ocr"],
  ["A specific evaluation or language", "support.form.focusOptions.specific"],
] as const;

function FundingForm() {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [frequency, setFrequency] = useState<"once" | "monthly">("monthly");
  const mutation = useMutation({ mutationFn: contributionsApi.pledge });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mutation.mutate({
      amount_usd: Number(data.get("amount")),
      frequency,
      focus: String(data.get("focus") || ""),
      contact: String(data.get("contact") || "").trim(),
      note: String(data.get("note") || "").trim() || undefined,
    });
  };
  return (
    <section className={formStyles.card} aria-labelledby="funding-form-title">
      <h2
        id="funding-form-title"
        className="text-xl font-semibold text-neutral-900 dark:text-neutral-100"
      >
        {t("support.form.title")}
      </h2>
      <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
        {t("support.form.intro")}
      </p>
      {mutation.isSuccess ? (
        <div className="mt-5 space-y-4">
          <FormFeedback
            success={t(
              mutation.data.frequency === "monthly"
                ? "support.form.successMonthly"
                : "support.form.successOnce",
              { amount: money(mutation.data.amount_usd) },
            )}
          />
          <p className="text-xs text-neutral-500">
            {t("support.form.reference", { id: mutation.data.id })}
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t("support.form.amount")} htmlFor="support-amount">
              <input
                type="number"
                id="support-amount"
                name="amount"
                min="1"
                max="1000000"
                step="0.01"
                defaultValue="100"
                required
                className={formStyles.input}
              />
            </Field>
            <fieldset>
              <legend className={formStyles.label}>
                {t("support.form.frequency")}
              </legend>
              <div className="flex gap-2">
                {(
                  [
                    ["monthly", t("support.form.monthly")],
                    ["once", t("support.form.once")],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={frequency === value}
                    onClick={() => setFrequency(value)}
                    className={`${frequency === value ? formStyles.primary : formStyles.secondary} flex-1`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label={t("support.form.focus")}
              htmlFor="support-focus"
            >
              <select
                id="support-focus"
                name="focus"
                className={formStyles.input}
              >
                {FOCUS_OPTIONS.map(([value, labelKey]) => (
                  <option key={value} value={value}>
                    {t(labelKey)}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label={t("support.form.contact")}
              htmlFor="support-contact"
              hint={t("support.form.contactHint")}
            >
              <input
                id="support-contact"
                name="contact"
                type="email"
                autoComplete="email"
                defaultValue={currentUser?.email || ""}
                required
                maxLength={320}
                className={formStyles.input}
              />
            </Field>
          </div>
          <Field
            label={t("support.form.note")}
            htmlFor="support-note"
          >
            <textarea
              id="support-note"
              name="note"
              rows={3}
              maxLength={3000}
              className={formStyles.input}
              placeholder={t("support.form.notePlaceholder")}
            />
          </Field>
          <FormFeedback error={mutation.error} />
          <SubmitButton pending={mutation.isPending}>
            {t("support.form.submit")}
          </SubmitButton>
        </form>
      )}
    </section>
  );
}

function BudgetReportForm({ budget }: { budget: FundingSummary["budget"] }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: contributionsApi.updateBudget,
    onSuccess: (data) =>
      queryClient.setQueryData(["platform", "support"], data),
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const spent = String(data.get("spent") || "");
    const reset = String(data.get("reset") || "");
    mutation.mutate({
      remaining_usd: Number(data.get("remaining")),
      ...(spent !== "" ? { spent_usd: Number(spent) } : {}),
      ...(reset ? { reset_at: new Date(reset).toISOString() } : {}),
      source: String(data.get("source") || "").trim(),
    });
  };
  return (
    <details className={`${formStyles.card} mt-6`}>
      <summary className="cursor-pointer text-sm font-semibold">
        {t("support.budgetForm.summary")}
      </summary>
      <p className="mt-3 text-sm leading-6 text-neutral-500">
        {t("support.budgetForm.intro")}
      </p>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={t("support.budgetForm.remaining")}
            htmlFor="budget-remaining"
          >
            <input
              id="budget-remaining"
              name="remaining"
              type="number"
              min="0"
              max="10000000"
              step="0.01"
              required
              defaultValue={budget.remaining_usd ?? ""}
              className={formStyles.input}
            />
          </Field>
          <Field
            label={t("support.budgetForm.spent")}
            htmlFor="budget-spent"
          >
            <input
              id="budget-spent"
              name="spent"
              type="number"
              min="0"
              max="10000000"
              step="0.01"
              defaultValue={budget.spent_usd ?? ""}
              className={formStyles.input}
            />
          </Field>
        </div>
        <Field label={t("support.budgetForm.reset")} htmlFor="budget-reset">
          <input
            id="budget-reset"
            name="reset"
            type="datetime-local"
            className={formStyles.input}
          />
        </Field>
        <Field
          label={t("support.budgetForm.source")}
          htmlFor="budget-source"
          hint={t("support.budgetForm.sourceHint")}
        >
          <input
            id="budget-source"
            name="source"
            minLength={5}
            maxLength={2000}
            required
            defaultValue={budget.source || ""}
            className={formStyles.input}
            placeholder={t("support.budgetForm.sourcePlaceholder")}
          />
        </Field>
        <FormFeedback
          error={mutation.error}
          success={
            mutation.isSuccess ? t("support.budgetForm.saved") : undefined
          }
        />
        <SubmitButton pending={mutation.isPending}>
          {t("support.budgetForm.submit")}
        </SubmitButton>
      </form>
    </details>
  );
}

export default function Support() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const user = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const support = useSupportSummary();
  // Card gifts need a payment page from the server; without it, or when the
  // Support data does not load, the rest of the page works as before.
  const giving = Boolean(support.data?.donation_url);
  const showForm = params.get("contribute") === "1";
  const toggleForm = () =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (showForm) next.delete("contribute");
        else next.set("contribute", "1");
        return next;
      },
      { replace: true },
    );
  const budget = support.data?.budget;
  const fundingUrl = safeExternalUrl(support.data?.funding_url);
  return (
    <PlatformPage>
      <PageHeading
        title={t("support.title")}
        action={
          <button
            type="button"
            className={formStyles.primary}
            onClick={toggleForm}
          >
            {showForm ? (
              <X className="size-4" aria-hidden />
            ) : (
              <Heart className="size-4" aria-hidden />
            )}
            {showForm ? t("support.closeForm") : t("support.offerSupport")}
          </button>
        }
      />
      {showForm && (
        <div className="mb-7">
          {isAuthenticated ? (
            <FundingForm />
          ) : (
            <SignInNotice action={t("support.signInAction")} />
          )}
        </div>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {giving && <GiveForm />}
          <QueryState
            loading={support.isLoading}
            error={support.error}
            onRetry={() => void support.refetch()}
          >
            {support.data && (
              <>
                <section
                  className={`${formStyles.card} mb-6 scroll-mt-6`}
                  id="budget"
                  aria-labelledby="budget-title"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 id="budget-title" className="text-lg font-semibold">
                      {t("support.budget.title")}
                    </h2>
                    {budget?.updated_at && (
                      <span className="text-xs text-neutral-500">
                        {t("support.budget.updated", {
                          date: formatDate(budget.updated_at),
                        })}
                      </span>
                    )}
                  </div>
                  <p className="mt-5 text-sm text-neutral-600 dark:text-neutral-400">
                    {t("support.budget.available")}
                  </p>
                  <p className={budget?.remaining_usd == null ? "text-base font-medium" : "mt-2 text-3xl font-semibold tracking-tight"}>
                    {budget?.remaining_usd == null
                      ? t("support.budget.notReported")
                      : money(budget.remaining_usd)}
                  </p>
                  {(budget?.spent_usd != null || budget?.reset_at) && <dl className="mt-6 divide-y divide-neutral-200 text-sm dark:divide-neutral-700">
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-neutral-500 dark:text-neutral-400">
                        {t("support.budget.spent")}
                      </dt>
                      <dd className="font-medium">
                        {budget?.spent_usd == null
                          ? t("support.budget.notReported")
                          : money(budget.spent_usd)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-neutral-500 dark:text-neutral-400">
                        {budget?.status === "expired"
                          ? t("support.budget.previousReset")
                          : t("support.budget.nextReset")}
                      </dt>
                      <dd className="font-medium">
                        {formatDate(budget?.reset_at)}
                      </dd>
                    </div>
                  </dl>}
                  <p className={formStyles.hint}>{t("site.give.budgetNote")}</p>
                  {budget?.status === "expired" && <p className={formStyles.hint}>{t("support.budget.expired")}</p>}
                  {budget?.remaining_usd != null && <p className={formStyles.hint}>{t("support.budget.excludesPledges")}</p>}
                  {budget?.source && (
                    <p className="mt-2 break-words text-xs leading-5 text-neutral-500">
                      {safeExternalUrl(budget.source) ? (
                        <Trans
                          i18nKey="support.budget.sourceLink"
                          components={{
                            link: (
                              <a
                                href={safeExternalUrl(budget.source)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary-700 underline dark:text-primary-300"
                              />
                            ),
                          }}
                        />
                      ) : (
                        t("support.budget.source", { source: budget.source })
                      )}
                    </p>
                  )}
                  {fundingUrl && !giving && (
                    <a
                      className={`${formStyles.secondary} mt-5`}
                      href={fundingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t("support.budget.fundingPartner")}
                      <ExternalLink className="size-4" aria-hidden />
                    </a>
                  )}
                </section>
                <section
                  className={formStyles.card}
                  aria-labelledby="partners-title"
                >
                  <h2 id="partners-title" className="text-lg font-semibold">
                    {t("support.partners.title")}
                  </h2>
                  <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                    {t("support.partners.intro")}
                  </p>
                  <ul className="mt-5 divide-y divide-neutral-200 dark:divide-neutral-700">
                    {support.data.partners.map((partner) => (
                      <li
                        key={partner.name}
                        className="flex items-start gap-4 py-5 first:pt-0 last:pb-0"
                      >
                        <span
                          aria-hidden
                          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm font-semibold text-primary-700 dark:bg-primary-900/40 dark:text-primary-300"
                        >
                          {partner.name === "Khyentse Foundation"
                            ? "KF"
                            : partner.name === "Italian Buddhist Union"
                              ? "UBI"
                              : partner.name
                                  .split(" ")
                                  .slice(0, 2)
                                  .map((word) => word[0])
                                  .join("")}
                        </span>
                        <div>
                          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                            {partner.name}
                          </h3>
                          <p className="mt-1 text-sm font-medium text-primary-700 dark:text-primary-300">
                            {partner.role}
                          </p>
                          {partner.monthly_commitment_usd != null && (
                            <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                              {t("support.partners.perMonth", {
                                amount: money(partner.monthly_commitment_usd),
                              })}
                            </p>
                          )}
                          {partner.description && (
                            <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                              {partner.description}
                            </p>
                          )}
                          {partner.monthly_commitment_usd == null &&
                            !partner.description && (
                              <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                                {t("support.partners.noAmount")}
                              </p>
                            )}
                        </div>
                      </li>
                    ))}
                  </ul>
                  {(support.data.supporters?.length ?? 0) > 0 && (
                    <div className="mt-6 border-t border-neutral-200 pt-5 dark:border-neutral-700">
                      <h3 className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
                        {t("site.home.supporters.donors")}
                      </h3>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {support.data.supporters!.map((supporter) => (
                          <li key={supporter.name} className="rounded-md border border-neutral-200 px-2 py-0.5 text-sm dark:border-neutral-700">
                            {supporter.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
                {isAuthenticated && user.data?.data?.role === "admin" && (
                  <BudgetReportForm budget={support.data.budget} />
                )}
              </>
            )}
          </QueryState>
        </div>
        <aside className="space-y-6">
          <section className="rounded-2xl border border-primary-200 bg-primary-50 p-5 sm:p-6 dark:border-primary-900 dark:bg-primary-950/30">
            <h2 className="text-base font-semibold">
              {t("support.expertise.title")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
              {t("support.expertise.intro")}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/studio" className={formStyles.secondary}>
                {t("support.expertise.openStudio")}
              </Link>
              <Link to="/evaluate" className={formStyles.quiet}>
                {t("support.expertise.vote")}
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </PlatformPage>
  );
}
