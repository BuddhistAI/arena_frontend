// AIs write first drafts of the texts of recordings or page images, or answer
// the questions, for the owner (design: docs/designs/2026-12-24-drafts-by-ais.md). The highest cost
// is in sight before the start. The site never says which AI wrote a draft.
import { useId, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, LoaderCircle, RotateCw, Square, Upload } from "lucide-react";
import { Link } from "react-router-dom";
import { papersApi } from "../../api/papers";
import { useAuth } from "../../auth/use-auth-hook";
import { scriptLang } from "../../lib/script";
import type { DraftFiles, DraftOptions, DraftStart, PaperDetail, PaperDrafts } from "../../types/papers";
import { FormFeedback, SubmitButton } from "../studio/FormUI";
import { formStyles as s, money } from "../studio/formUtils";
import { ui } from "../ui/styles";
import { useDraftWords } from "./draftWords";
import { getsAnswers } from "./kinds";
import { FileButton } from "./QuestionInputs";

const START_WITH = 3;
const START_ANSWERS_WITH = 4;
const SHOWN = 20;
const working = (drafts?: PaperDrafts) => drafts?.run?.status === "queued" || drafts?.run?.status === "running";
/** Up, never down: this is "at most". */
const most = (value: number) => money(Math.ceil(value * 100 - 1e-6) / 100);

/** Starts the AIs. The same request keeps its id, so that a lost answer never
 *  starts, or pays, twice. */
function useStart(paper: PaperDetail, onDone: () => void) {
  const queryClient = useQueryClient();
  const requestId = useRef<string | null>(null);
  const mutation = useMutation({
    mutationFn: (body: Omit<DraftStart, "request_id">) => {
      requestId.current ??= crypto.randomUUID();
      return papersApi.startDrafts(paper.id, { ...body, request_id: requestId.current });
    },
    onSuccess: () => { requestId.current = null; onDone(); },
    // The price or the list of AIs may have changed.
    onError: () => void queryClient.invalidateQueries({ queryKey: ["platform", "draftOptions"] }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ["platform", "drafts"] }),
  });
  return { mutation, forget: () => { requestId.current = null; mutation.reset(); } };
}

function ChooseAIs({ paper, options, onClose }: { paper: PaperDetail; options: DraftOptions; onClose: () => void }) {
  const { t } = useDraftWords(paper.kind);
  const id = useId();
  const both = options.files.practice > 0 && options.files.practice < options.files.all;
  const [files, setFiles] = useState<DraftFiles>(options.files.practice > 0 ? "practice" : "all");
  const [chosen, setChosen] = useState(() => options.models.filter((model) => model.first).slice(0, getsAnswers(paper.kind) ? START_ANSWERS_WITH : START_WITH).map((model) => model.id));
  const [all, setAll] = useState(!options.models.some((model) => model.first));
  const start = useStart(paper, onClose);
  const picked = options.models.filter((model) => chosen.includes(model.id));
  const cost = picked.reduce((sum, model) => sum + model.most_usd[files], 0);
  const count = options.files[files];
  const choose = (change: () => void) => { change(); start.forget(); };
  const shown = options.models.filter((model) => all || model.first || chosen.includes(model.id));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (picked.length && !start.mutation.isPending) start.mutation.mutate({ model_ids: picked.map((model) => model.id), files, max_usd: cost });
  };
  return (
    <form onSubmit={submit} aria-label={t("papers.drafts.start")} className="space-y-5">
      {both && (
        <fieldset>
          <legend className="mb-2 font-semibold">{t("papers.drafts.which")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["practice", "all"] as const).map((which) => (
              <label key={which} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-neutral-300 px-3 py-2 text-sm font-medium has-checked:border-primary-600 has-checked:bg-primary-50 dark:border-neutral-600 dark:has-checked:border-primary-400 dark:has-checked:bg-primary-950/40">
                <input type="radio" name={`${id}-files`} checked={files === which} onChange={() => choose(() => setFiles(which))} className="size-4 accent-primary-600" />
                {t(`papers.drafts.${which}`, { count: options.files[which] })}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="mb-2 font-semibold">{t("papers.drafts.ais")}</legend>
        <ul className="max-h-96 divide-y divide-neutral-200 overflow-y-auto rounded-xl border border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
          {shown.map((model) => {
            const on = chosen.includes(model.id);
            return (
              <li key={model.id}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-60">
                  <input type="checkbox" checked={on} disabled={!on && chosen.length >= options.max_models} className="size-4 shrink-0 accent-primary-600"
                    onChange={() => choose(() => setChosen(on ? chosen.filter((other) => other !== model.id) : [...chosen, model.id]))} />
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{model.name}</span>
                  <span className="shrink-0 text-neutral-600 dark:text-neutral-400">{t("papers.answers.most", { cost: most(model.most_usd[files]) })}</span>
                </label>
              </li>
            );
          })}
        </ul>
        <p className={s.hint}>{t("papers.drafts.maximum", { count: options.max_models })} {t("papers.drafts.language")}</p>
        {options.models.some((model) => !model.first) && (
          <button type="button" className={`${s.quiet} -ml-3`} aria-expanded={all} onClick={() => setAll(!all)}>
            {t(all ? "papers.list.showFewer" : "papers.drafts.showAll", { count: options.models.length })}
          </button>
        )}
      </fieldset>
      <div className="space-y-1">
        <p className="text-xl font-semibold">{t("papers.answers.most", { cost: most(cost) })}</p>
        <p className="text-sm leading-6">{t("papers.drafts.sum", { files: count, ais: picked.length, drafts: count * picked.length })}</p>
        <p className="text-sm leading-6">
          {options.payer && `${t(options.payer === "personal" ? "papers.answers.youPay" : "papers.answers.sitePays")} `}
          {t("papers.drafts.limit")} {t(`papers.drafts.sent.${paper.kind}`)}
        </p>
      </div>
      {!options.payer && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          {t("papers.drafts.needKey")} <Link to="/studio?action=wallet" className="font-medium underline">{t("papers.drafts.addKey")}</Link>
        </p>
      )}
      <FormFeedback error={start.mutation.error} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={start.mutation.isPending} disabled={!picked.length || !options.payer}>{t("papers.drafts.start")}</SubmitButton>
        <button type="button" className={s.secondary} onClick={onClose}>{t("papers.texts.close")}</button>
      </div>
    </form>
  );
}

/** Texts by an AI that this site cannot call. */
function SendTexts({ paper, onClose }: { paper: PaperDetail; onClose: () => void }) {
  const { t } = useDraftWords(paper.kind);
  const id = useId();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [file, setFile] = useState<File>();
  const send = useMutation({
    mutationFn: (table: File) => papersApi.addDraftFile(paper.id, name.trim(), table),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["platform", "drafts"] }); onClose(); },
  });
  return (
    <form aria-label={t("papers.drafts.file")} className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (file && name.trim()) send.mutate(file); }}>
      <p className="text-sm leading-6">{t("papers.drafts.fileText")}</p>
      <div>
        <label htmlFor={`${id}-name`} className={s.label}>{t("papers.drafts.fileName")}</label>
        <input id={`${id}-name`} className={s.input} required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} />
      </div>
      <FileButton label={t("papers.texts.table")} accept=".csv,.tsv,.jsonl,.json" file={file} onFile={(picked) => { setFile(picked); send.reset(); }} />
      <FormFeedback error={send.error} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={send.isPending} disabled={!file || !name.trim()}>{t("papers.drafts.send")}</SubmitButton>
        <button type="button" className={s.secondary} onClick={onClose}>{t("papers.texts.close")}</button>
      </div>
    </form>
  );
}

function Progress({ paper, drafts }: { paper: PaperDetail; drafts: PaperDrafts }) {
  const { t } = useDraftWords(paper.kind);
  const queryClient = useQueryClient();
  const run = drafts.run;
  const busy = working(drafts);
  const again = useStart(paper, () => undefined);
  const stop = useMutation({
    mutationFn: () => papersApi.stopDrafts(paper.id),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ["platform", "drafts"] }),
  });
  const count = t("papers.drafts.ready", { done: drafts.ready, total: drafts.total });
  const good = !busy && drafts.ready === drafts.total;
  const state = busy ? (run?.stopping ? "stopping" : "working") : good ? "allReady"
    : run?.status === "cancelled" ? "stopped" : run?.status === "budget_exhausted" ? "limitReached" : run?.status === "failed" ? "broken" : "someFailed";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <p className="text-xl font-semibold">{count}</p>
        {run && <p className="text-sm text-neutral-600 dark:text-neutral-400">{t("papers.drafts.spent", { spent: money(run.spent_usd), most: most(run.budget_usd) })}</p>}
      </div>
      <div role="progressbar" aria-label={t("papers.drafts.title")} aria-valuemin={0} aria-valuemax={drafts.total} aria-valuenow={drafts.ready} aria-valuetext={count}
        className="h-2.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
        <div className="h-full bg-primary-600 dark:bg-primary-400" style={{ width: `${(drafts.ready / drafts.total) * 100}%` }} />
      </div>
      <p role="status" className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm leading-6 ${good
        ? "bg-green-50 text-green-800 dark:bg-green-950/40 dark:text-green-300"
        : busy ? "bg-neutral-100 dark:bg-neutral-800" : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"}`}>
        {busy && <LoaderCircle size={18} aria-hidden="true" className="mt-0.5 shrink-0 animate-spin motion-reduce:animate-none" />}
        <span>{t(`papers.drafts.state.${state}`, { count: drafts.failed })}{run && !busy && !run.cost_complete && ` ${t("papers.drafts.unknownCost")}`}</span>
      </p>
      <FormFeedback error={stop.error ?? again.mutation.error} />
      <div className="flex flex-wrap items-center gap-3">
        {busy && <button type="button" className={s.secondary} disabled={stop.isPending || run?.stopping} onClick={() => stop.mutate()}><Square size={16} aria-hidden="true" />{t("papers.drafts.stop")}</button>}
        {!busy && drafts.again > 0 && (
          <>
            <button type="button" className={s.secondary} disabled={again.mutation.isPending} onClick={() => again.mutation.mutate({ again: true, max_usd: drafts.again_usd })}>
              <RotateCw size={16} aria-hidden="true" />{t("papers.drafts.again", { count: drafts.again })}
            </button>
            <span className="text-sm">{t("papers.answers.most", { cost: most(drafts.again_usd) })}</span>
          </>
        )}
      </div>
    </div>
  );
}

function DraftList({ paper, drafts }: { paper: PaperDetail; drafts: PaperDrafts }) {
  const { t } = useDraftWords(paper.kind);
  const [all, setAll] = useState(false);
  const busy = working(drafts);
  return (
    <div className="space-y-2">
      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
        {(all ? drafts.files : drafts.files.slice(0, SHOWN)).map((item) => {
          const ready = item.drafts.filter((draft) => draft.status === "done").length;
          const failed = item.drafts.filter((draft) => draft.status === "failed").length;
          return (
            <li key={item.file}>
              <details className="px-4">
                <summary className="min-h-12 cursor-pointer py-3 text-sm">
                  <span lang={scriptLang(item.question)} className="font-medium [overflow-wrap:anywhere]">{item.question ?? item.file}</span>
                  <span className={`ml-3 ${failed ? "font-medium text-red-700 dark:text-red-400" : "text-neutral-600 dark:text-neutral-400"}`}>
                    {[failed > 0 && t("papers.drafts.failedCount", { count: failed }), t("papers.drafts.fileReady", { done: ready, total: item.drafts.length })].filter(Boolean).join(", ")}
                  </span>
                </summary>
                <ul className="space-y-3 pb-4 pl-4 text-sm leading-6">
                  {item.drafts.map((draft) => (
                    <li key={draft.label}>
                      <p className="text-neutral-600 dark:text-neutral-400">{t("papers.drafts.label", { letter: draft.label })}</p>
                      {draft.status === "done"
                        ? <p lang={scriptLang(draft.text ?? "")} className="whitespace-pre-line [overflow-wrap:anywhere]">{draft.text}</p>
                        : <p>{t(draft.problem ? `papers.drafts.problems.${draft.problem}` : busy ? "papers.drafts.waiting" : "papers.drafts.notWritten")}</p>}
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
      {drafts.files.length > SHOWN && (
        <button type="button" className={s.secondary} onClick={() => setAll(!all)}>
          {all ? t("papers.list.showFewer") : t("papers.list.showAll", { count: drafts.files.length })}
        </button>
      )}
      <p className={ui.muted}>{t("papers.drafts.hidden")}</p>
    </div>
  );
}

export function Drafts({ paper }: { paper: PaperDetail }) {
  const { t } = useDraftWords(paper.kind);
  const { currentUser } = useAuth();
  const [open, setOpen] = useState<"ais" | "file" | null>(null);
  const query = useQuery({
    queryKey: ["platform", "drafts", currentUser?.id, paper.id],
    queryFn: () => papersApi.drafts(paper.id), retry: 1,
    refetchInterval: ({ state }) => working(state.data) ? 3000 : false,
  });
  const options = useQuery({
    queryKey: ["platform", "draftOptions", currentUser?.id, paper.id, paper.version],
    queryFn: () => papersApi.draftOptions(paper.id), enabled: open === "ais", retry: false, staleTime: 60_000,
  });
  const drafts = query.data;
  const busy = working(drafts);
  return (
    <section aria-labelledby="paper-drafts" className={`${s.card} space-y-4`}>
      <div>
        <h2 id="paper-drafts" className={ui.h2}>{t("papers.drafts.title")}</h2>
        <p className="mt-1 text-sm leading-6">{t("papers.drafts.text")}</p>
      </div>
      <FormFeedback error={query.error} />
      {drafts && drafts.total > 0 && <Progress paper={paper} drafts={drafts} />}
      {drafts && !busy && open === null && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={drafts.total ? s.secondary : s.primary} onClick={() => setOpen("ais")}><Bot size={17} aria-hidden="true" />{t(drafts.total ? "papers.drafts.more" : "papers.drafts.choose")}</button>
          <button type="button" className={s.quiet} onClick={() => setOpen("file")}><Upload size={17} aria-hidden="true" />{t("papers.drafts.file")}</button>
        </div>
      )}
      {open === "ais" && !busy && (options.data
        ? <ChooseAIs paper={paper} options={options.data} onClose={() => setOpen(null)} />
        : options.error
          ? <><FormFeedback error={options.error} /><button type="button" className={s.secondary} onClick={() => void options.refetch()}>{t("papers.retry")}</button></>
          : <p role="status" className="text-sm">{t("papers.answers.counting")}</p>)}
      {open === "file" && !busy && <SendTexts paper={paper} onClose={() => setOpen(null)} />}
      {drafts && drafts.files.length > 0 && <DraftList paper={paper} drafts={drafts} />}
    </section>
  );
}
