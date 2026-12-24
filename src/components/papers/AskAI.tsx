// One AI does a piece of work for a paper: choose it with its highest cost in
// sight, then see how far it is.
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LoaderCircle, Square } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/use-auth-hook";
import type { TaskOptions, TaskRun } from "../../types/papers";
import { FormFeedback, SubmitButton } from "../studio/FormUI";
import { formStyles as s, money } from "../studio/formUtils";
import { atWork } from "./atWork";

/** Up, never down: this is "at most". */
const most = (value: number) => money(Math.ceil(value * 100 - 1e-6) / 100);
const NONE = "";

export interface AskStart { request_id: string; model_id: string | null; max_usd: number }

export function AskAI({ name, options, count, action, sent, without, onStart, onDone, onClose, children }: {
  /** Names the query of the options. */
  name: readonly unknown[];
  options: () => Promise<TaskOptions>;
  /** What the AI does it for, for example "12 questions". */
  count: (count: number) => string;
  action: string;
  /** Who receives what. */
  sent: string;
  /** The words for doing it without an AI, where that is possible. */
  without?: string;
  onStart: (body: AskStart) => Promise<unknown>;
  onDone: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const id = useId();
  const [chosen, setChosen] = useState<string | null>(null);
  // The same request keeps its id, so that a lost answer never pays twice.
  const requestId = useRef<string | null>(null);
  const query = useQuery({ queryKey: ["platform", "taskOptions", currentUser?.id, ...name], queryFn: options, retry: false, staleTime: 60_000, gcTime: 0 });
  const start = useMutation({
    mutationFn: (body: Omit<AskStart, "request_id">) => {
      requestId.current ??= crypto.randomUUID();
      return onStart({ ...body, request_id: requestId.current });
    },
    onSuccess: () => { requestId.current = null; onDone(); },
    // The price or the list of AIs may have changed.
    onError: () => void query.refetch(),
  });
  const data = query.data;
  if (!data) {
    return query.error
      ? <><FormFeedback error={query.error} /><button type="button" className={s.secondary} onClick={() => void query.refetch()}>{t("papers.retry")}</button></>
      : <p role="status" className="text-sm">{t("papers.answers.counting")}</p>;
  }
  const first = without && !data.payer ? NONE : (data.models.find((model) => model.first) ?? data.models[0])?.id ?? NONE;
  const value = chosen ?? first;
  const model = data.models.find((entry) => entry.id === value);
  const ordered = [...data.models.filter((entry) => entry.first), ...data.models.filter((entry) => !entry.first)];
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!start.isPending) start.mutate({ model_id: model?.id ?? null, max_usd: model?.most_usd ?? 0 });
  };
  return (
    <form onSubmit={submit} aria-label={action} className="space-y-4">
      {children}
      <div>
        <label htmlFor={`${id}-ai`} className={s.label}>{t("papers.ask.which")}</label>
        <select id={`${id}-ai`} className={s.input} value={value} onChange={(event) => { setChosen(event.target.value); requestId.current = null; start.reset(); }}>
          {without && <option value={NONE}>{without}</option>}
          {ordered.map((entry) => <option key={entry.id} value={entry.id}>{`${entry.name} (${t("papers.answers.most", { cost: most(entry.most_usd) })})`}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <p className="text-xl font-semibold">{model ? t("papers.answers.most", { cost: most(model.most_usd) }) : t("papers.ask.free")}</p>
        <p className="text-sm leading-6">{count(data.count)}</p>
        {model && (
          <p className="text-sm leading-6">
            {data.payer && `${t(data.payer === "personal" ? "papers.answers.youPay" : "papers.answers.sitePays")} `}{t("papers.drafts.limit")} {sent}
          </p>
        )}
      </div>
      {model && !data.payer && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          {t("papers.drafts.needKey")} <Link to="/studio?action=wallet" className="font-medium underline">{t("papers.drafts.addKey")}</Link>
        </p>
      )}
      <FormFeedback error={start.error} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={start.isPending} disabled={Boolean(model && !data.payer) || (!model && !without)}>{action}</SubmitButton>
        <button type="button" className={s.secondary} onClick={onClose}>{t("papers.texts.close")}</button>
      </div>
    </form>
  );
}

/** The last run: at work, or what went wrong. Nothing when all went well. */
export function RunState({ run, onStop }: { run?: TaskRun | null; onStop: () => Promise<unknown> }) {
  const { t } = useTranslation();
  const stop = useMutation({ mutationFn: onStop });
  if (!run) return null;
  const busy = atWork(run);
  if (!busy && run.status === "completed" && !run.failed) return null;
  const state = busy ? (run.stopping ? "stopping" : "working") : run.status === "cancelled" ? "stopped"
    : run.status === "budget_exhausted" ? "limitReached" : run.status === "failed" ? "broken" : "someFailed";
  return (
    <div className="space-y-2">
      <p role="status" className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm leading-6 ${busy ? "bg-neutral-100 dark:bg-neutral-800"
        : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"}`}>
        {busy && <LoaderCircle size={18} aria-hidden="true" className="mt-0.5 shrink-0 animate-spin motion-reduce:animate-none" />}
        <span>{t(`papers.ask.state.${state}`, { count: run.failed })}{!busy && !run.cost_complete && ` ${t("papers.drafts.unknownCost")}`}</span>
      </p>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        {t("papers.ask.progress", { done: run.done, total: run.total })} · {t("papers.drafts.spent", { spent: money(run.spent_usd), most: most(run.budget_usd) })}
      </p>
      <FormFeedback error={stop.error} />
      {busy && <button type="button" className={s.secondary} disabled={stop.isPending || run.stopping} onClick={() => stop.mutate()}><Square size={16} aria-hidden="true" />{t("papers.drafts.stop")}</button>}
    </div>
  );
}
