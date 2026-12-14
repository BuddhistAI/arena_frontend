import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock3, Cpu, ExternalLink, Heart, Users, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/use-auth-hook";
import { contributionsApi } from "../api/contributions";
import { useCurrentUser } from "../hooks/useUsers";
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

function FundingForm() {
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
        Offer inference support
      </h2>
      <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
        Tell us what you would like to contribute. This records your interest
        and contact details; it does not collect a payment.
      </p>
      {mutation.isSuccess ? (
        <div className="mt-5 space-y-4">
          <FormFeedback
            success={
              <>
                {money(mutation.data.amount_usd)}{" "}
                {mutation.data.frequency === "monthly"
                  ? "per month"
                  : "one-time"}{" "}
                in support has been recorded. No payment has been taken. Your
                contact details are saved for follow-up.
              </>
            }
          />
          <p className="text-xs text-neutral-500">
            Reference: {mutation.data.id}
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Amount (USD)" htmlFor="support-amount">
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
              <legend className={formStyles.label}>Frequency</legend>
              <div className="flex gap-2">
                {(
                  [
                    ["monthly", "Monthly"],
                    ["once", "One-time"],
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
              label="What would you like to support?"
              htmlFor="support-focus"
            >
              <select
                id="support-focus"
                name="focus"
                className={formStyles.input}
              >
                <option value="General evaluation fund">
                  General evaluation fund
                </option>
                <option value="Translation evaluations">
                  Translation evaluations
                </option>
                <option value="Buddhist knowledge evaluations">
                  Buddhist knowledge evaluations
                </option>
                <option value="OCR and transcription evaluations">
                  OCR and transcription evaluations
                </option>
                <option value="A specific evaluation or language">
                  A specific evaluation or language
                </option>
              </select>
            </Field>
            <Field
              label="Contact email"
              htmlFor="support-contact"
              hint="Visible to platform administrators, not published."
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
            label="Organization or additional details (optional)"
            htmlFor="support-note"
          >
            <textarea
              id="support-note"
              name="note"
              rows={3}
              maxLength={3000}
              className={formStyles.input}
              placeholder="Your organization, preferred language, or an evaluation you would like to support"
            />
          </Field>
          <FormFeedback error={mutation.error} />
          <SubmitButton pending={mutation.isPending}>
            Record contribution interest
          </SubmitButton>
        </form>
      )}
    </section>
  );
}

function BudgetReportForm({ budget }: { budget: FundingSummary["budget"] }) {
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
        Update the reported budget
      </summary>
      <p className="mt-3 text-sm leading-6 text-neutral-500">
        Record a balance from the funding account or a verified statement.
        Sponsor promises and contribution interest should not be counted as
        available funds.
      </p>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Remaining allowance (USD)" htmlFor="budget-remaining">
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
            label="Spent this period (USD, optional)"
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
        <Field label="Next reset (optional)" htmlFor="budget-reset">
          <input
            id="budget-reset"
            name="reset"
            type="datetime-local"
            className={formStyles.input}
          />
        </Field>
        <Field
          label="Reporting source"
          htmlFor="budget-source"
          hint="A public reference or a short description of the verified statement. Do not include credentials or private account details."
        >
          <input
            id="budget-source"
            name="source"
            minLength={5}
            maxLength={2000}
            required
            defaultValue={budget.source || ""}
            className={formStyles.input}
            placeholder="Account statement checked on…"
          />
        </Field>
        <FormFeedback
          error={mutation.error}
          success={mutation.isSuccess ? "Reported budget updated." : undefined}
        />
        <SubmitButton pending={mutation.isPending}>
          Save reported balance
        </SubmitButton>
      </form>
    </details>
  );
}

export default function Support() {
  const { isAuthenticated } = useAuth();
  const user = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const support = useQuery({
    queryKey: ["platform", "support"],
    queryFn: contributionsApi.support,
    staleTime: 60_000,
    retry: 1,
  });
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
        title="Help good Buddhist AI get tested"
        eyebrow="Support"
        description="Support the evaluations that help people find useful models and skills."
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
            {showForm ? "Close form" : "Offer inference support"}
          </button>
        }
      />
      {showForm && (
        <div className="mb-7">
          {isAuthenticated ? (
            <FundingForm />
          ) : (
            <SignInNotice action="offer support" />
          )}
        </div>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <QueryState
            loading={support.isLoading}
            error={support.error}
            onRetry={() => void support.refetch()}
          >
            {support.data && (
              <>
                <section
                  className={`${formStyles.card} mb-6`}
                  aria-labelledby="budget-title"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 id="budget-title" className="text-lg font-semibold">
                      Reported inference budget
                    </h2>
                    {budget?.updated_at && (
                      <span className="text-xs text-neutral-500">
                        Updated {formatDate(budget.updated_at)}
                      </span>
                    )}
                  </div>
                  <p className="mt-5 text-sm text-neutral-600 dark:text-neutral-400">
                    Remaining usable allowance
                  </p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                    {budget?.remaining_usd == null
                      ? "Not reported"
                      : money(budget.remaining_usd)}
                  </p>
                  <dl className="mt-6 divide-y divide-neutral-200 text-sm dark:divide-neutral-700">
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-neutral-500 dark:text-neutral-400">
                        Spent this period
                      </dt>
                      <dd className="font-medium">
                        {budget?.spent_usd == null
                          ? "Not reported"
                          : money(budget.spent_usd)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-neutral-500 dark:text-neutral-400">
                        {budget?.status === "expired"
                          ? "Previous allowance reset"
                          : "Next allowance reset"}
                      </dt>
                      <dd className="font-medium">
                        {formatDate(budget?.reset_at)}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                    {budget?.remaining_usd == null
                      ? budget?.status === "expired"
                        ? "The previous report has expired. A new balance needs to be reported for this allowance period."
                        : "A current balance has not been reported. Recurring sponsor commitments are listed separately below."
                      : "This is the latest reported balance. Sponsor commitments and pending contributions are separate from this amount."}
                  </p>
                  {budget?.source && (
                    <p className="mt-2 break-words text-xs leading-5 text-neutral-500">
                      Source:{" "}
                      {safeExternalUrl(budget.source) ? (
                        <a
                          href={safeExternalUrl(budget.source)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-700 underline dark:text-primary-300"
                        >
                          View reporting source
                        </a>
                      ) : (
                        budget.source
                      )}
                    </p>
                  )}
                  {fundingUrl && (
                    <a
                      className={`${formStyles.secondary} mt-5`}
                      href={fundingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Contribute through our funding partner
                      <ExternalLink className="size-4" aria-hidden />
                    </a>
                  )}
                </section>
                <section
                  className={formStyles.card}
                  aria-labelledby="partners-title"
                >
                  <h2 id="partners-title" className="text-lg font-semibold">
                    Our partners
                  </h2>
                  <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                    Support described by the project team.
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
                              {money(partner.monthly_commitment_usd)} per month
                              in inference support. This is a recurring
                              commitment, not the current remaining balance.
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
                                An inference amount has not been specified.
                              </p>
                            )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
                {isAuthenticated && user.data?.data?.role === "admin" && (
                  <BudgetReportForm budget={support.data.budget} />
                )}
              </>
            )}
          </QueryState>
        </div>
        <aside className="space-y-6">
          <section className={formStyles.card}>
            <h2 className="text-lg font-semibold">
              What support makes possible
            </h2>
            <ul className="mt-5 space-y-5">
              {[
                {
                  icon: Cpu,
                  title: "Compare more models",
                  description:
                    "Generate answers for useful, representative Buddhist tasks.",
                },
                {
                  icon: Users,
                  title: "Support better evaluations",
                  description:
                    "Prepare human comparisons and run AI voting with clear criteria.",
                },
                {
                  icon: Clock3,
                  title: "Keep recommendations useful",
                  description:
                    "Repeat evaluations as models, skills, and test sets improve.",
                },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <item.icon
                    className="mt-0.5 size-5 shrink-0 text-primary-600 dark:text-primary-400"
                    aria-hidden
                  />
                  <div>
                    <h3 className="text-sm font-semibold">{item.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border border-primary-200 bg-primary-50 p-5 sm:p-6 dark:border-primary-900 dark:bg-primary-950/30">
            <h2 className="text-base font-semibold">
              Contribute your expertise
            </h2>
            <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
              Add a difficult test case, share a skill, or help compare
              responses.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/studio" className={formStyles.secondary}>
                Open Studio
              </Link>
              <Link to="/evaluate" className={formStyles.quiet}>
                Take part in voting
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </PlatformPage>
  );
}
