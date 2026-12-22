import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ArrowRight, CheckCircle2, ExternalLink, HandHelping } from "lucide-react";
import { useAuth } from "../auth/use-auth-hook";
import { GROUPS, gapsApi, gapText, type GapOfferRequest, type PublicGap, type PublicGapStatus } from "../api/gaps";
import { PlatformPage, PageHeading, QueryState, EmptyState } from "../components/platform/PlatformUI";
import { evaluationLink } from "../components/platform/platformUtils";
import { PRESETS, presetLink } from "../components/platform/presets";
import { Field, FormFeedback, SubmitButton } from "../components/studio/FormUI";
import { formStyles, formatDate } from "../components/studio/formUtils";
import { sendError } from "../components/formErrors";
import { Honeypot } from "../components/Honeypot";
import { DISCUSSIONS_URL } from "../components/navigation";
import { ui } from "../components/ui/styles";


const WIKIPEDIA = {
  coi: "https://en.wikipedia.org/wiki/Wikipedia:Conflict_of_interest",
  sources: "https://en.wikipedia.org/wiki/Wikipedia:Reliable_sources",
};
const link = "font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300";
const STATUS_TONE: Record<PublicGapStatus, string> = {
  retested: "border-green-300 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-300",
  writing: "border-primary-300 bg-primary-50 text-primary-800 dark:border-primary-800 dark:bg-primary-950/40 dark:text-primary-200",
  confirmed: "border-saffron-300 bg-saffron-50 text-saffron-800 dark:border-saffron-800 dark:bg-saffron-950/40 dark:text-saffron-200",
};

const domain = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/** The kind of work's ranking, for the three kinds that have one. */
const bestAiLink = (task: PublicGap["task"]) => {
  const preset = PRESETS.find((item) => item.id === task);
  return preset ? presetLink(preset) : null;
};

function OfferForm({ gap, title, onClose }: { gap: PublicGap; title: string; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const { isAuthenticated } = useAuth();
  const mutation = useMutation({ mutationFn: (request: GapOfferRequest) => gapsApi.offer(gap.reference, request, isAuthenticated) });
  const id = `offer-${gap.reference}`;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;
    const data = new FormData(event.currentTarget);
    mutation.mutate({
      message: String(data.get("message") ?? "").trim(),
      contact: String(data.get("contact") ?? "").trim() || undefined,
      keep_contact: data.get("keep_contact") === "on",
      ui_language: i18n.resolvedLanguage ?? i18n.language,
      leave_empty: String(data.get("leave_empty") ?? "") || undefined,
    });
  };
  if (mutation.isSuccess) {
    return (
      <div role="status" className="space-y-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm leading-6 dark:border-green-900 dark:bg-green-950/40">
        <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-5 text-green-700 dark:text-green-400" aria-hidden />{t("gaps.help.sent")}</p>
        <p>{t("gaps.help.reference", { reference: mutation.data.reference })}</p>
        <p>
          <a href={DISCUSSIONS_URL} target="_blank" rel="noopener noreferrer" className={link}>{t("gaps.help.github")}</a>
        </p>
      </div>
    );
  }
  const error = mutation.error && sendError(mutation.error, t, "gaps.help.notSent", "gaps.help.tooMany");
  return (
    <form onSubmit={submit} aria-labelledby={`${id}-title`} className="relative space-y-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-700 dark:bg-neutral-950">
      <h4 id={`${id}-title`} className="font-semibold">{t("gaps.help.title", { title })}</h4>
      <p className={ui.muted}>{t("gaps.help.intro")}</p>
      <Field label={t("gaps.help.message")} htmlFor={`${id}-message`}>
        <textarea id={`${id}-message`} name="message" required maxLength={3000} rows={4} className={formStyles.input} />
      </Field>
      <Field label={t("gaps.help.contact")} htmlFor={`${id}-contact`} hint={t("gaps.help.contactHint")}>
        <input id={`${id}-contact`} name="contact" maxLength={320} className={formStyles.input} />
      </Field>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="keep_contact" className="mt-1 size-4 accent-primary-600" />
        <span>{t("gaps.help.keep")}</span>
      </label>
      <p className={ui.hint}>{t("gaps.help.privacy")}</p>
      <Honeypot />
      <FormFeedback error={error} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={mutation.isPending}>{t("gaps.help.send")}</SubmitButton>
        <button type="button" className={formStyles.secondary} onClick={onClose}>{t("gaps.help.cancel")}</button>
      </div>
    </form>
  );
}

export function GapCard({ gap }: { gap: PublicGap }) {
  const { t, i18n } = useTranslation();
  const [helping, setHelping] = useState(false);
  const text = gapText(gap, i18n.resolvedLanguage ?? i18n.language);
  const best = bestAiLink(gap.task);
  const meta = [t(`gaps.task.${gap.task}`), gap.language, gap.tradition].filter(Boolean).join(" · ");
  const lang = text.english ? "en" : undefined;
  return (
    <li className={`${ui.card} space-y-3 p-5`} data-testid="gap-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 lang={lang} className="text-lg font-semibold leading-snug">{text.title}</h3>
          <p className={ui.muted}>{meta}</p>
        </div>
        <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_TONE[gap.status]}`}>{t(`gaps.status.${gap.status}`)}</span>
      </div>
      <p lang={lang} className="text-base leading-7">{text.description}</p>
      <p className="text-sm">
        <span className="font-medium">{t("gaps.source")}: </span>
        {gap.test_id
          ? <Link to={evaluationLink("/leaderboards", gap.test_id)} className={link}>{t("gaps.fromTest")}</Link>
          : gap.report_count ? t("gaps.fromReportsCount", { count: gap.report_count }) : t("gaps.fromReports")}
      </p>
      <details className="group text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-primary-700 dark:text-primary-300">{t("gaps.details")}</summary>
        <dl className="mt-2 space-y-3 leading-6">
          {gap.filled_by && (
            <div><dt className="font-medium">{t("gaps.filledBy")}</dt><dd>{gap.filled_by}</dd></div>
          )}
          {gap.links.length > 0 && (
            <div>
              <dt className="font-medium">{t("gaps.material")}</dt>
              <dd>
                <ul className="mt-1 space-y-1">
                  {gap.links.map((item) => (
                    <li key={item.url}>
                      <a href={item.url} target="_blank" rel="noopener nofollow ugc" className={`${link} inline-flex items-center gap-1`}>
                        {item.label}<ExternalLink size={14} aria-hidden="true" />
                      </a>{" "}
                      <span className="text-neutral-500 dark:text-neutral-400">({domain(item.url)})</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
          {gap.status === "retested" && (
            <div>
              <dt className="font-medium">{t("gaps.note")}</dt>
              {text.note && <dd lang={lang}>{text.note}</dd>}
              <dd className="mt-1 flex flex-wrap gap-x-4">
                {gap.test_id && <Link to={evaluationLink("/leaderboards", gap.test_id)} className={link}>{t("gaps.before")}</Link>}
                {gap.retest_id && <Link to={evaluationLink("/leaderboards", gap.retest_id)} className={link}>{t("gaps.after")}</Link>}
              </dd>
              <dd className="mt-1 text-neutral-600 dark:text-neutral-400">{t("gaps.notSure")}</dd>
            </div>
          )}
          {best && <div><Link to={best} className={link}>{t("gaps.bestAi")}</Link></div>}
          <div className="text-neutral-600 dark:text-neutral-400">
            {t("gaps.writtenBy")}{text.english && ` ${t("gaps.inEnglish")}.`}{" "}
            {t("gaps.updated", { date: formatDate(gap.updated_at) })}
          </div>
        </dl>
      </details>
      {gap.status !== "retested" && (helping
        ? <OfferForm gap={gap} title={text.title} onClose={() => setHelping(false)} />
        : (
          <button type="button" className={formStyles.secondary} onClick={() => setHelping(true)}>
            <HandHelping size={16} aria-hidden="true" />{t("gaps.help.open")}
          </button>
        ))}
    </li>
  );
}

function WikipediaGuide() {
  const { t } = useTranslation();
  return (
    <details className={`${ui.card} p-5`}>
      <summary className="min-h-11 cursor-pointer font-semibold">{t("gaps.wikipedia.title")}</summary>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6">
        <li>{t("gaps.wikipedia.neutral")}</li>
        <li>{t("gaps.wikipedia.sources")}</li>
        <li>{t("gaps.wikipedia.connected")}</li>
        <li>{t("gaps.wikipedia.rules")}</li>
      </ul>
      <p className="mt-3 flex flex-wrap gap-x-4 text-sm">
        <a href={WIKIPEDIA.coi} target="_blank" rel="noopener noreferrer" className={link}>{t("gaps.wikipedia.linkCoi")}</a>
        <a href={WIKIPEDIA.sources} target="_blank" rel="noopener noreferrer" className={link}>{t("gaps.wikipedia.linkSources")}</a>
      </p>
    </details>
  );
}

/** Gaps: what AI gets wrong (design: docs/designs/2026-12-23-improve-ai-together.md).
 *  Everything comes from the server; nothing here is a sample. */
export default function Gaps() {
  const { t } = useTranslation();
  const list = useQuery({ queryKey: ["platform", "gaps"], queryFn: gapsApi.list, staleTime: 60_000 });
  const report = <Link to="/report" className={ui.primary}><AlertTriangle size={16} aria-hidden="true" />{t("site.header.report")}</Link>;
  return (
    <PlatformPage>
      <PageHeading title={t("gaps.title")} description={t("gaps.intro")} action={report} />
      <QueryState loading={list.isLoading} error={list.error} onRetry={() => void list.refetch()}>
        {list.data && (list.data.total === 0
          ? <EmptyState title={t("gaps.empty")} description={t("gaps.emptyHint")} action={report} icon={<AlertTriangle size={23} aria-hidden="true" />} />
          : (
            <div className="space-y-10">
              {GROUPS.filter((status) => list.data.counts[status] > 0).map((status) => (
                <section key={status} aria-labelledby={`gaps-${status}`}>
                  <h2 id={`gaps-${status}`} className="text-xl font-semibold">{t(`gaps.groups.${status}`)}</h2>
                  <ul className="mt-4 grid gap-4 lg:grid-cols-2">
                    {list.data.items.filter((gap) => gap.status === status).map((gap) => <GapCard key={gap.reference} gap={gap} />)}
                  </ul>
                </section>
              ))}
            </div>
          ))}
      </QueryState>
      <div className="mt-10 space-y-4">
        <WikipediaGuide />
        <Link to="/support" className={`${ui.quiet} !px-0`}>{t("gaps.support")}<ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
    </PlatformPage>
  );
}
