import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { GAP_LANGUAGES, gapsApi, type AdminGap, type GapChange, type GapLanguage, type GapStatus } from "../../api/gaps";
import type { ReportTask } from "../../api/community";
import { QueryState } from "../platform/PlatformUI";
import { FormFeedback } from "./FormUI";
import { formStyles, formatDate } from "./formUtils";

const STATUSES: GapStatus[] = ["draft", "confirmed", "writing", "retested"];
const TASKS: ReportTask[] = ["knowledge", "translation", "transcription", "other"];
const LANGUAGE_NAMES: Record<GapLanguage, string> = { bo: "བོད་ཡིག", "zh-Hans": "简体中文", "zh-Hant": "繁體中文" };

/** What a new gap starts with: empty, or a report's kind of work, language and reference. */
export interface GapDraft { task?: ReportTask; language?: string | null; report?: string }

const linesToLinks = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
  const [label, url] = line.includes("|") ? line.split("|").map((part) => part.trim()) : [line, line];
  return { label: label || url, url };
});
const linksToLines = (gap?: AdminGap) => (gap?.links ?? []).map((item) => `${item.label} | ${item.url}`).join("\n");

const value = (data: FormData, name: string) => String(data.get(name) ?? "").trim();

/** Add or change one gap. The server checks the rules again. */
export function GapForm({ gap, start, onDone }: { gap?: AdminGap; start?: GapDraft; onDone: () => void }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [problem, setProblem] = useState("");
  const id = gap?.reference ?? "new";
  const save = useMutation({
    mutationFn: (change: GapChange) => gap ? gapsApi.update(gap.reference, change)
      : gapsApi.create(change as GapChange & Pick<AdminGap, "title" | "description" | "task">),
    onSuccess: () => {
      ["gaps", "admin-gaps", "inbox"].forEach((key) => void client.invalidateQueries({ queryKey: ["platform", key] }));
      onDone();
    },
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const status = value(data, "status") as GapStatus;
    const reports = value(data, "reports").split(",").map((ref) => ref.trim()).filter(Boolean);
    if (status !== "draft" && reports.length && data.get("private") !== "on") {
      setProblem(t("gaps.admin.privateNeeded"));
      return;
    }
    setProblem("");
    const translations = Object.fromEntries(GAP_LANGUAGES.flatMap((code) => {
      const title = value(data, `${code}-title`);
      const description = value(data, `${code}-description`);
      return title && description
        ? [[code, { title, description, note: value(data, `${code}-note`) || null, checked: data.get(`${code}-checked`) === "on" }]]
        : [];
    }));
    save.mutate({
      title: value(data, "title"),
      description: value(data, "description"),
      task: value(data, "task") as ReportTask,
      language: value(data, "language") || null,
      tradition: value(data, "tradition") || null,
      status,
      filled_by: value(data, "filled_by") || null,
      filled_by_agreed: data.get("filled_by_agreed") === "on",
      filled_by_consent: value(data, "filled_by_consent") || null,
      links: linesToLinks(value(data, "links")),
      links_checked: data.get("links_checked") === "on",
      note: value(data, "note") || null,
      test_id: value(data, "test_id") || null,
      retest_id: value(data, "retest_id") || null,
      translations,
      report_refs: reports,
    });
  };
  const field = (name: string, label: string, defaultValue?: string | null, long = false) => (
    <div>
      <label htmlFor={`${id}-${name}`} className={formStyles.label}>{label}</label>
      {long
        ? <textarea id={`${id}-${name}`} name={name} rows={3} defaultValue={defaultValue ?? ""} className={formStyles.input} />
        : <input id={`${id}-${name}`} name={name} defaultValue={defaultValue ?? ""} className={formStyles.input} />}
    </div>
  );
  const tick = (name: string, label: string, checked?: boolean) => (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={checked} className="mt-1 size-4 accent-primary-600" />
      <span>{label}</span>
    </label>
  );
  const reports = gap?.report_refs.join(", ") ?? start?.report ?? "";
  return (
    <form onSubmit={submit} className={`${formStyles.card} space-y-4`} aria-label={gap ? gap.reference : t("gaps.admin.new")}>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">{t("gaps.admin.intro")}</p>
      {field("title", t("gaps.admin.titleField"), gap?.title)}
      {field("description", t("gaps.admin.description"), gap?.description, true)}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-task`} className={formStyles.label}>{t("gaps.admin.task")}</label>
          <select id={`${id}-task`} name="task" defaultValue={gap?.task ?? start?.task ?? "knowledge"} className={formStyles.input}>
            {TASKS.map((task) => <option key={task} value={task}>{t(`gaps.task.${task}`)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-status`} className={formStyles.label}>{t("gaps.admin.status")}</label>
          <select id={`${id}-status`} name="status" defaultValue={gap?.status ?? "draft"} className={formStyles.input}>
            {STATUSES.map((status) => <option key={status} value={status}>{t(`gaps.status.${status}`)}</option>)}
          </select>
        </div>
        {field("language", t("gaps.admin.language"), gap?.language ?? start?.language)}
        {field("tradition", t("gaps.admin.tradition"), gap?.tradition)}
      </div>
      {field("reports", t("gaps.admin.reports"), reports)}
      {tick("private", t("gaps.admin.private"))}
      {field("filled_by", t("gaps.admin.filledBy"), gap?.filled_by)}
      {tick("filled_by_agreed", t("gaps.admin.filledByAgreed"), gap?.filled_by_agreed)}
      {field("filled_by_consent", t("gaps.admin.filledByConsent"), gap?.filled_by_consent)}
      {field("links", t("gaps.admin.links"), linksToLines(gap), true)}
      {tick("links_checked", t("gaps.admin.linksChecked"), gap?.links_checked)}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("test_id", t("gaps.admin.testId"), gap?.test_id)}
        {field("retest_id", t("gaps.admin.retestId"), gap?.retest_id)}
      </div>
      {field("note", t("gaps.admin.note"), gap?.note, true)}
      {GAP_LANGUAGES.map((code) => {
        const version = gap?.translations[code];
        return (
          <details key={code} className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700" open={Boolean(version)}>
            <summary className="cursor-pointer text-sm font-medium">{t("gaps.admin.translation", { language: LANGUAGE_NAMES[code] })}</summary>
            <div className="mt-3 space-y-3" lang={code}>
              {field(`${code}-title`, t("gaps.admin.titleField"), version?.title)}
              {field(`${code}-description`, t("gaps.admin.description"), version?.description, true)}
              {field(`${code}-note`, t("gaps.admin.note"), version?.note, true)}
              {tick(`${code}-checked`, t("gaps.admin.translationChecked"), version?.checked)}
            </div>
          </details>
        );
      })}
      <FormFeedback error={problem ? new Error(problem) : save.error} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={formStyles.primary} disabled={save.isPending}>{t("gaps.admin.save")}</button>
        <button type="button" className={formStyles.secondary} onClick={onDone}>{t("gaps.help.cancel")}</button>
      </div>
    </form>
  );
}

function Offers({ reference }: { reference: string }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const list = useQuery({ queryKey: ["platform", "admin-gaps", "offers", reference], queryFn: () => gapsApi.offers(reference) });
  const remove = useMutation({
    mutationFn: gapsApi.removeOffer,
    onSuccess: () => void client.invalidateQueries({ queryKey: ["platform", "admin-gaps"] }),
  });
  return (
    <QueryState loading={list.isLoading} error={list.error} onRetry={() => void list.refetch()}>
      <FormFeedback error={remove.error} />
      <ul className="space-y-3">
        {list.data?.items.map((offer) => (
          <li key={offer.reference} className="rounded-lg border border-neutral-200 p-3 text-sm dark:border-neutral-700">
            <p className="font-medium">{offer.reference} · {formatDate(offer.created_at)}{offer.ui_language ? ` · ${offer.ui_language}` : ""}</p>
            <p className="mt-1 whitespace-pre-wrap break-words">{offer.message}</p>
            {offer.contact && <p className="mt-1 break-all">{offer.contact}</p>}
            <button type="button" className={`${formStyles.secondary} mt-2`} disabled={remove.isPending}
              onClick={() => { if (window.confirm(t("gaps.admin.confirmDeleteOffer", { reference: offer.reference }))) remove.mutate(offer.reference); }}>
              {t("gaps.admin.delete")}
            </button>
          </li>
        ))}
      </ul>
    </QueryState>
  );
}

function GapRow({ gap }: { gap: AdminGap }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [offers, setOffers] = useState(false);
  const remove = useMutation({
    mutationFn: gapsApi.remove,
    onSuccess: () => ["gaps", "admin-gaps"].forEach((key) => void client.invalidateQueries({ queryKey: ["platform", key] })),
  });
  if (editing) return <li><GapForm gap={gap} onDone={() => setEditing(false)} /></li>;
  return (
    <li className={`${formStyles.card} space-y-2`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{gap.reference} · {gap.title}</h3>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">{t(`gaps.status.${gap.status}`)} · {formatDate(gap.updated_at ?? gap.created_at)}</span>
      </div>
      <p className="whitespace-pre-wrap text-sm">{gap.description}</p>
      <FormFeedback error={remove.error} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={formStyles.secondary} onClick={() => setEditing(true)}>{t("common.edit")}</button>
        {gap.offers > 0 && (
          <button type="button" className={formStyles.secondary} aria-expanded={offers} onClick={() => setOffers((open) => !open)}>
            {t("gaps.admin.offers", { count: gap.offers })}
          </button>
        )}
        <button type="button" className={formStyles.quiet} disabled={remove.isPending}
          onClick={() => { if (window.confirm(t("gaps.admin.confirmDelete", { reference: gap.reference }))) remove.mutate(gap.reference); }}>
          {t("gaps.admin.delete")}
        </button>
      </div>
      {offers && <Offers reference={gap.reference} />}
    </li>
  );
}

/** The Gaps tab of the Community inbox, for administrators. */
export default function GapsAdmin({ start, onStarted }: { start?: GapDraft; onStarted?: () => void }) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(Boolean(start));
  const list = useQuery({ queryKey: ["platform", "admin-gaps"], queryFn: gapsApi.adminList });
  const done = () => { setAdding(false); onStarted?.(); };
  return (
    <div className="space-y-4">
      {adding
        ? <GapForm start={start} onDone={done} />
        : <button type="button" className={formStyles.primary} onClick={() => setAdding(true)}>{t("gaps.admin.new")}</button>}
      <QueryState loading={list.isLoading} error={list.error} onRetry={() => void list.refetch()}>
        {list.data && (list.data.items.length === 0
          ? <p className="text-sm">{t("gaps.admin.empty")}</p>
          : <ul className="space-y-4">{list.data.items.map((gap) => <GapRow key={`${gap.reference}-${gap.updated_at}`} gap={gap} />)}</ul>)}
      </QueryState>
    </div>
  );
}
