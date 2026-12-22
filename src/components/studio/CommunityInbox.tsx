import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  communityApi,
  type GiftItem,
  type GiftStatus,
  type HelpRequestItem,
  type HelpStatus,
  type MistakeReportItem,
  type ReportStatus,
} from "../../api/community";
import { QueryState } from "../platform/PlatformUI";
import { Pagination } from "../platform/Pagination";
import { FormFeedback } from "./FormUI";
import { formStyles, formatDate, safeExternalUrl } from "./formUtils";
import GapsAdmin, { type GapDraft } from "./GapsAdmin";

type Kind = "reports" | "help" | "gifts" | "gaps";
const PAGE = 20;

const REPORT_STATUSES: ReportStatus[] = ["new", "read", "kept", "not_usable"];
const HELP_STATUSES: HelpStatus[] = ["new", "in_contact", "plan_agreed", "closed"];
const GIFT_STATUSES: GiftStatus[] = ["started", "received", "not_received"];

/** Text that people sent: always plain text, never formatted. */
function Plain({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm">{value}</dd>
    </div>
  );
}

function PlainLink({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  const url = safeExternalUrl(value);
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">{label}</dt>
      <dd className="mt-0.5 break-all text-sm">
        {url ? <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="text-primary-700 underline dark:text-primary-300">{value}</a> : value}
      </dd>
    </div>
  );
}

function StatusSelect<T extends string>({ id, value, statuses, prefix, onChange, disabled }: {
  id: string;
  value: T;
  statuses: T[];
  prefix: string;
  onChange: (value: T) => void;
  disabled: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <label htmlFor={id} className={formStyles.label}>{t("site.inbox.status")}</label>
      <select id={id} className={`${formStyles.input} sm:w-56`} value={value} disabled={disabled}
        onChange={(event) => onChange(event.target.value as T)}>
        {statuses.map((status) => <option key={status} value={status}>{t(`${prefix}.${status}`)}</option>)}
      </select>
    </div>
  );
}

function Item({ title, meta, children }: { title: string; meta: string; children: ReactNode }) {
  return (
    <li className={`${formStyles.card} space-y-3`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{title}</h3>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">{meta}</span>
      </div>
      {children}
    </li>
  );
}

type ListProps = { page: number; onPage: (page: number) => void };
type ReportProps = ListProps & { onMakeGap: (draft: GapDraft) => void };

/** Pages of 20, below the list, as on the other Studio lists. */
function Pager({ total, page, onPage }: { total: number; page: number; onPage: (page: number) => void }) {
  const { t } = useTranslation();
  if (total <= PAGE) return null;
  return <Pagination label={t("site.account.inbox")} page={page} pageSize={PAGE} total={total} onChange={onPage} />;
}

function Reports({ page, onPage, onMakeGap }: ReportProps) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const list = useQuery({ queryKey: ["platform", "inbox", "reports", page], queryFn: () => communityApi.reports(undefined, (page - 1) * PAGE) });
  const refresh = () => ["inbox", "inbox-summary"].forEach((key) => void client.invalidateQueries({ queryKey: ["platform", key] }));
  const update = useMutation({ mutationFn: ({ ref, status }: { ref: string; status: ReportStatus }) => communityApi.updateReport(ref, status), onSuccess: refresh });
  const remove = useMutation({ mutationFn: communityApi.deleteReport, onSuccess: refresh });
  return (
    <QueryState loading={list.isLoading} error={list.error} onRetry={() => void list.refetch()}>
      <FormFeedback error={update.error || remove.error} />
      {list.data && (list.data.items.length === 0 ? <p className="text-sm">{t("site.inbox.empty")}</p> : (
        <ul className="space-y-4">
          {list.data.items.map((item: MistakeReportItem) => (
            <Item key={item.reference} title={`${item.reference} · ${t(`site.inbox.reportTask.${item.task}`)}`} meta={formatDate(item.created_at)}>
              <dl className="grid gap-3">
                <Plain label={t("site.report.aiName")} value={item.ai_name} />
                <Plain label={t("site.report.language")} value={item.language} />
                <Plain label={t("site.report.question")} value={item.question} />
                <Plain label={t("site.report.answer")} value={item.answer} />
                <Plain label={t("site.report.problem")} value={item.problem} />
                <Plain label={t("site.report.source")} value={item.source} />
                <PlainLink label={t("site.report.link")} value={item.conversation_url} />
                <Plain label={t("site.report.email")} value={item.email} />
                <Plain label={t("site.inbox.uiLanguage")} value={item.ui_language} />
                {item.user_id && <Plain label={t("site.inbox.account")} value={item.user_id} />}
              </dl>
              <div className="flex flex-wrap items-end gap-3">
                <StatusSelect id={`report-${item.reference}`} value={item.status} statuses={REPORT_STATUSES} prefix="site.inbox.reportStatus"
                  disabled={update.isPending} onChange={(status) => update.mutate({ ref: item.reference, status })} />
                <button type="button" className={formStyles.secondary}
                  onClick={() => onMakeGap({ task: item.task, language: item.language, report: item.reference })}>
                  {t("gaps.admin.fromReport")}
                </button>
                <button type="button" className={formStyles.secondary} disabled={remove.isPending}
                  onClick={() => { if (window.confirm(t("site.inbox.confirmDelete", { reference: item.reference }))) remove.mutate(item.reference); }}>
                  {t("site.inbox.delete")}
                </button>
              </div>
            </Item>
          ))}
        </ul>
      ))}
      {list.data && <Pager total={list.data.total} page={page} onPage={onPage} />}
    </QueryState>
  );
}

function HelpRow({ item }: { item: HelpRequestItem }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [note, setNote] = useState(item.team_note ?? "");
  const [evaluation, setEvaluation] = useState(item.evaluation_id ?? "");
  const refresh = () => ["inbox", "inbox-summary"].forEach((key) => void client.invalidateQueries({ queryKey: ["platform", key] }));
  const update = useMutation({
    mutationFn: (change: Parameters<typeof communityApi.updateHelpRequest>[1]) => communityApi.updateHelpRequest(item.reference, change),
    onSuccess: refresh,
  });
  const answers = item.answers;
  return (
    <Item title={`${item.reference}${item.withdrawn ? ` · ${t("site.inbox.withdrawn")}` : ""}`} meta={formatDate(item.created_at)}>
      <dl className="grid gap-3">
        <Plain label={t("site.help.goal")} value={answers?.goal ?? item.goal} />
        {answers && <Plain label={t("site.inbox.answers")} value={[
          `${t("site.help.task")}: ${answers.task}`,
          answers.input_language && `${t("site.help.inputLanguage")}: ${answers.input_language}`,
          answers.output_language && `${t("site.help.outputLanguage")}: ${answers.output_language}`,
          `${t("site.help.material")}: ${t(`site.help.materialKind.${answers.material_kind}`)}`,
          `${t("site.help.answers")}: ${t(`site.help.hasAnswers.${answers.has_answers}`)}`,
          `${t("site.help.graders")}: ${t(`site.help.gradersChoice.${answers.graders}`)}`,
          answers.limit_usd != null && `${t("site.help.limit")}: ${answers.limit_usd}`,
        ].filter(Boolean).join("\n")} />}
        <Plain label={t("site.help.describe")} value={answers?.material} />
        <Plain label={t("site.help.requirements")} value={answers?.requirements} />
        <Plain label={t("site.inbox.plan")} value={item.plan} />
        <Plain label={t("site.inbox.account")} value={item.user_id} />
      </dl>
      <StatusSelect id={`help-${item.reference}`} value={item.status} statuses={HELP_STATUSES} prefix="site.help.status"
        disabled={update.isPending} onChange={(status) => update.mutate({ status })} />
      <form className="grid gap-3 sm:grid-cols-[1fr_auto]" onSubmit={(event) => { event.preventDefault(); update.mutate({ team_note: note, evaluation_id: evaluation }); }}>
        <div className="space-y-3">
          <div>
            <label htmlFor={`note-${item.reference}`} className={formStyles.label}>{t("site.inbox.note")}</label>
            <textarea id={`note-${item.reference}`} maxLength={500} rows={2} className={formStyles.input} value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
          <div>
            <label htmlFor={`evaluation-${item.reference}`} className={formStyles.label}>{t("site.inbox.evaluation")}</label>
            <input id={`evaluation-${item.reference}`} maxLength={100} className={formStyles.input} value={evaluation} onChange={(event) => setEvaluation(event.target.value)} />
          </div>
        </div>
        <button type="submit" className={`${formStyles.secondary} self-end`} disabled={update.isPending}>{t("common.save")}</button>
      </form>
      <FormFeedback error={update.error} success={update.isSuccess ? t("site.inbox.saved") : undefined} />
    </Item>
  );
}

function HelpRequests({ page, onPage }: ListProps) {
  const { t } = useTranslation();
  const list = useQuery({ queryKey: ["platform", "inbox", "help", page], queryFn: () => communityApi.helpRequests(undefined, (page - 1) * PAGE) });
  return (
    <QueryState loading={list.isLoading} error={list.error} onRetry={() => void list.refetch()}>
      {list.data && (list.data.items.length === 0 ? <p className="text-sm">{t("site.inbox.empty")}</p> : (
        <ul className="space-y-4">{list.data.items.map((item) => <HelpRow key={`${item.reference}-${item.updated_at}`} item={item} />)}</ul>
      ))}
      {list.data && <Pager total={list.data.total} page={page} onPage={onPage} />}
    </QueryState>
  );
}

function GiftRow({ item }: { item: GiftItem }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [amount, setAmount] = useState(item.amount_received == null ? "" : String(item.amount_received));
  const [name, setName] = useState(item.display_name ?? "");
  const refresh = () => ["inbox", "inbox-summary", "support"].forEach((key) => void client.invalidateQueries({ queryKey: ["platform", key] }));
  const update = useMutation({
    mutationFn: (change: Parameters<typeof communityApi.updateGift>[1]) => communityApi.updateGift(item.reference, change),
    onSuccess: refresh,
  });
  return (
    <Item title={`${item.reference} · ${t(`site.inbox.purpose.${item.purpose}`)}`} meta={formatDate(item.created_at)}>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Plain label={t("site.inbox.showName")} value={item.show_name ? t("site.inbox.yes") : t("site.inbox.no")} />
        <Plain label={t("site.give.nameToShow")} value={item.display_name} />
        <Plain label={t("site.report.email")} value={item.email} />
        <Plain label={t("site.inbox.uiLanguage")} value={item.ui_language} />
      </dl>
      <StatusSelect id={`gift-${item.reference}`} value={item.status} statuses={GIFT_STATUSES} prefix="site.inbox.giftStatus"
        disabled={update.isPending} onChange={(status) => update.mutate({ status })} />
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
        event.preventDefault();
        update.mutate({ ...(amount ? { amount_received: Number(amount) } : {}), display_name: name || undefined });
      }}>
        <div>
          <label htmlFor={`amount-${item.reference}`} className={formStyles.label}>{t("site.inbox.amount")}</label>
          <input id={`amount-${item.reference}`} type="number" min="0.01" step="0.01" className={formStyles.input} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </div>
        <div>
          <label htmlFor={`name-${item.reference}`} className={formStyles.label}>{t("site.inbox.correctName")}</label>
          <input id={`name-${item.reference}`} maxLength={120} className={formStyles.input} value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button type="submit" className={formStyles.secondary} disabled={update.isPending}>{t("common.save")}</button>
          {item.show_name && item.display_name && (
            <button type="button" className={formStyles.secondary} disabled={update.isPending}
              onClick={() => update.mutate({ name_approved: !item.name_approved })}>
              {item.name_approved ? t("site.inbox.unapprove") : t("site.inbox.approve")}
            </button>
          )}
          {item.show_name && (
            <button type="button" className={formStyles.quiet} disabled={update.isPending}
              onClick={() => update.mutate({ show_name: false, name_approved: false })}>
              {t("site.inbox.removeName")}
            </button>
          )}
        </div>
      </form>
      {item.name_approved && <p className="text-sm text-green-700 dark:text-green-400">{t("site.inbox.nameShown")}</p>}
      <FormFeedback error={update.error} success={update.isSuccess ? t("site.inbox.saved") : undefined} />
    </Item>
  );
}

function Gifts({ page, onPage }: ListProps) {
  const { t } = useTranslation();
  const [old, setOld] = useState(false);
  const list = useQuery({ queryKey: ["platform", "inbox", "gifts", old, page], queryFn: () => communityApi.gifts(undefined, old, (page - 1) * PAGE) });
  return (
    <>
      <label className="mb-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={old} onChange={(event) => { setOld(event.target.checked); onPage(1); }} className="size-4 accent-primary-600" />
        {t("site.inbox.showOld")}
      </label>
      <QueryState loading={list.isLoading} error={list.error} onRetry={() => void list.refetch()}>
        {list.data && (list.data.items.length === 0 ? <p className="text-sm">{t("site.inbox.empty")}</p> : (
          <ul className="space-y-4">{list.data.items.map((item) => <GiftRow key={`${item.reference}-${item.updated_at}`} item={item} />)}</ul>
        ))}
        {list.data && <Pager total={list.data.total} page={page} onPage={onPage} />}
      </QueryState>
    </>
  );
}

/** The administrators' inbox: mistake reports, help requests and gifts.
 *  The server sends no email; this page and the count in the account menu
 *  are how the team learns of new items. */
export default function CommunityInbox() {
  const { t } = useTranslation();
  const [kind, setKind] = useState<Kind>("reports");
  const [pages, setPages] = useState<Record<Kind, number>>({ reports: 1, help: 1, gifts: 1, gaps: 1 });
  const [gapDraft, setGapDraft] = useState<GapDraft | undefined>();
  const makeGap = (draft: GapDraft) => { setGapDraft(draft); setKind("gaps"); };
  const summary = useQuery({ queryKey: ["platform", "inbox-summary"], queryFn: communityApi.inboxSummary, retry: false });
  const totals = { reports: summary.data?.reports ?? 0, help: summary.data?.help_requests ?? 0, gifts: summary.data?.gifts ?? 0, gaps: 0 };
  const page = pages[kind];
  const onPage = (next: number) => setPages((current) => ({ ...current, [kind]: next }));
  return (
    <section aria-labelledby="inbox-title">
      <h2 id="inbox-title" className="text-xl font-semibold">{t("site.account.inbox")}</h2>
      <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{t("site.inbox.intro")}</p>
      <div role="tablist" aria-label={t("site.account.inbox")} className="my-4 flex flex-wrap gap-2">
        {(["reports", "help", "gifts", "gaps"] as const).map((id) => (
          <button key={id} type="button" role="tab" aria-selected={kind === id} onClick={() => setKind(id)}
            className={kind === id ? formStyles.primary : formStyles.secondary}>
            {id === "gaps" ? t("gaps.admin.tab") : t(`site.inbox.${id === "help" ? "helpRequests" : id}`)}
            {totals[id] > 0 && <span className="rounded-full bg-white/20 px-2 text-xs">{t("site.inbox.newCount", { count: totals[id] })}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {kind === "reports" ? <Reports page={page} onPage={onPage} onMakeGap={makeGap} />
          : kind === "help" ? <HelpRequests page={page} onPage={onPage} />
          : kind === "gifts" ? <Gifts page={page} onPage={onPage} />
          : <GapsAdmin key={gapDraft?.report ?? "list"} start={gapDraft} onStarted={() => setGapDraft(undefined)} />}
      </div>
    </section>
  );
}
