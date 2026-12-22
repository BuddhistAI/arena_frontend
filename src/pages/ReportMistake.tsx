import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { CheckCircle2 } from "lucide-react";
import { useAuth } from "../auth/use-auth-hook";
import { sendError } from "../components/formErrors";
import { communityApi, type MistakeReportRequest, type ReportTask } from "../api/community";
import { PlatformPage, PageHeading } from "../components/platform/PlatformUI";
import { Field, FormFeedback, SubmitButton } from "../components/studio/FormUI";
import { formStyles } from "../components/studio/formUtils";
import { DISCUSSIONS_URL } from "../components/navigation";
import { Honeypot } from "../components/Honeypot";

const TASKS: { id: ReportTask; label: string }[] = [
  { id: "knowledge", label: "site.presets.knowledge" },
  { id: "translation", label: "site.presets.translation" },
  { id: "transcription", label: "site.presets.transcription" },
  { id: "other", label: "site.report.other" },
];

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();

/** Report an AI mistake: for anyone, without an account. */
export default function ReportMistake() {
  const { t, i18n } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [formKey, setFormKey] = useState(0);
  const mutation = useMutation({
    mutationFn: (request: MistakeReportRequest) => communityApi.reportMistake(request, isAuthenticated),
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;
    const data = new FormData(event.currentTarget);
    const optional = (name: string) => text(data, name) || undefined;
    mutation.mutate({
      task: text(data, "task") as ReportTask,
      ai_name: optional("ai_name"),
      language: optional("language"),
      question: text(data, "question"),
      answer: text(data, "answer"),
      problem: text(data, "problem"),
      source: optional("source"),
      conversation_url: optional("conversation_url"),
      email: optional("email"),
      may_share: data.get("may_share") === "on",
      ui_language: i18n.resolvedLanguage ?? i18n.language,
      leave_empty: optional("leave_empty"),
    });
  };
  if (mutation.isSuccess) {
    return (
      <PlatformPage><div className="mx-auto max-w-3xl">
        <section role="status" className={`${formStyles.card} space-y-3`}>
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <CheckCircle2 className="size-6 text-green-700 dark:text-green-400" aria-hidden />
            {t("site.report.thanks")}
          </h1>
          <p className="text-base">{t("site.report.reference", { reference: mutation.data.reference })}</p>
          <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">{t("site.report.after")}</p>
          <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
            {t("gaps.reportAfter")}{" "}
            <Link to="/gaps" className="font-medium text-primary-700 underline dark:text-primary-300">{t("gaps.menu")}</Link>
          </p>
          <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
            {t("site.report.delete")}{" "}
            <a href={DISCUSSIONS_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-primary-700 underline dark:text-primary-300">
              {t("site.footer.discussions")}
            </a>
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button type="button" className={formStyles.primary} onClick={() => { mutation.reset(); setFormKey((key) => key + 1); }}>
              {t("site.report.another")}
            </button>
            <Link to="/" className={formStyles.secondary}>{t("site.menu.home")}</Link>
          </div>
        </section>
      </div></PlatformPage>
    );
  }
  const error = mutation.error && sendError(mutation.error, t, "site.report.notSent", "site.report.tooMany");
  return (
    <PlatformPage><div className="mx-auto max-w-3xl">
      <PageHeading title={t("site.header.report")} description={t("site.report.intro")} />
      <p className="-mt-2 mb-5 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{t("site.report.whatHappens")}</p>
      <form key={formKey} onSubmit={submit} className={`${formStyles.card} space-y-5`}>
        <fieldset>
          <legend className={formStyles.label}>{t("site.report.task")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {TASKS.map((task) => (
              <label key={task.id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 px-3 py-2 text-sm has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50 dark:border-neutral-600 dark:has-[:checked]:border-primary-400 dark:has-[:checked]:bg-primary-900/30">
                <input type="radio" name="task" value={task.id} required className="size-4 accent-primary-600" />
                {t(task.label)}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("site.report.aiName")} htmlFor="report-ai" hint={t("site.report.aiNameHint")}>
            <input id="report-ai" name="ai_name" maxLength={200} className={formStyles.input} />
          </Field>
          <Field label={t("site.report.language")} htmlFor="report-language" hint={t("site.report.languageHint")}>
            <input id="report-language" name="language" maxLength={200} className={formStyles.input} />
          </Field>
        </div>
        <Field label={t("site.report.question")} htmlFor="report-question">
          <textarea id="report-question" name="question" required maxLength={5000} rows={4} className={formStyles.input} />
        </Field>
        <Field label={t("site.report.answer")} htmlFor="report-answer">
          <textarea id="report-answer" name="answer" required maxLength={10000} rows={6} className={formStyles.input} />
        </Field>
        <Field label={t("site.report.problem")} htmlFor="report-problem">
          <textarea id="report-problem" name="problem" required maxLength={5000} rows={4} className={formStyles.input} />
        </Field>
        <Field label={t("site.report.source")} htmlFor="report-source">
          <textarea id="report-source" name="source" maxLength={2000} rows={2} className={formStyles.input} />
        </Field>
        <Field label={t("site.report.link")} htmlFor="report-link">
          <input id="report-link" name="conversation_url" type="url" maxLength={2000} placeholder="https://" className={formStyles.input} />
        </Field>
        <Field label={t("site.report.email")} htmlFor="report-email" hint={t("site.report.emailHint")}>
          <input id="report-email" name="email" type="email" autoComplete="email" maxLength={320} className={formStyles.input} />
        </Field>
        <Honeypot />
        <label className="flex items-start gap-3 text-sm leading-6">
          <input type="checkbox" name="may_share" required className="mt-1 size-4 shrink-0 accent-primary-600" />
          <span>{t("site.report.consent")}</span>
        </label>
        <div className="space-y-1 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          <p>{t("site.report.privacy")}</p>
          {isAuthenticated && <p>{t("site.report.signedIn")}</p>}
        </div>
        <FormFeedback error={error} />
        <SubmitButton pending={mutation.isPending}>
          {mutation.isPending ? t("site.common.sending") : t("site.report.send")}
        </SubmitButton>
      </form>
    </div></PlatformPage>
  );
}
