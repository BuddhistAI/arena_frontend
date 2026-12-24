// One recording or page image with its text (design:
// docs/designs/2026-12-24-correct-the-drafts.md). The owner's work is saved
// while they type; a person who checks sends a text once.
import { useCallback, useEffect, useId, useRef, useState, type RefObject } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, CircleHelp, ZoomIn, ZoomOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArenaRequestError } from "../../api/arenaRequest";
import { papersApi } from "../../api/papers";
import { scriptLang } from "../../lib/script";
import type { PaperTextItem, PaperTexts, TextSave } from "../../types/papers";
import { FormFeedback } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";

const PAUSE = 1000;
const RETRY = 5000;
const NONE = "";
/** Saves what is not saved yet; false when that failed. */
export type Flush = () => Promise<boolean>;

export function Media({ paperId, kind, file }: { paperId: string; kind: PaperTexts["kind"]; file: string }) {
  const { t } = useTranslation();
  const [large, setLarge] = useState(false);
  const [broken, setBroken] = useState(false);
  const [source, setSource] = useState<string>();
  const query = useQuery({ queryKey: ["platform", "textMedia", paperId, file], queryFn: () => papersApi.media(paperId, file), staleTime: Infinity, gcTime: 60_000, retry: 1 });
  useEffect(() => {
    if (!query.data) return;
    const url = URL.createObjectURL(query.data);
    setSource(url);
    setBroken(false);
    return () => URL.revokeObjectURL(url);
  }, [query.data]);
  if (query.error || broken) {
    return (
      <div className="space-y-2">
        <FormFeedback error={t("papers.fix.mediaError")} />
        <button type="button" className={s.secondary} onClick={() => void query.refetch()}>{t("papers.fix.mediaRetry")}</button>
      </div>
    );
  }
  if (!source) return <p role="status" className="text-sm">{t("papers.answers.counting")}</p>;
  if (kind === "recordings") {
    return <audio controls src={source} aria-label={t("papers.fix.audio", { file })} className="w-full" onError={() => setBroken(true)} />;
  }
  return (
    <div className="space-y-2">
      <div tabIndex={0} role="group" aria-label={t("papers.fix.image", { file })} className="max-h-[45dvh] overflow-auto rounded-xl border border-neutral-200 bg-white lg:max-h-[70dvh] dark:border-neutral-700">
        <img src={source} alt={t("papers.fix.image", { file })} className={large ? "w-[220%] max-w-none" : "w-full"} onError={() => setBroken(true)} />
      </div>
      <button type="button" className={`${s.quiet} -ml-3`} onClick={() => setLarge(!large)}>
        {large ? <ZoomOut size={17} aria-hidden="true" /> : <ZoomIn size={17} aria-hidden="true" />}{t(large ? "papers.fix.zoomOut" : "papers.fix.zoom")}
      </button>
    </div>
  );
}

function TextField({ value, onChange, language, disabled }: { value: string; onChange: (text: string) => void; language: string; disabled?: boolean }) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={s.label}>{t("papers.fix.text")}</label>
      <textarea id={id} rows={4} maxLength={20000} spellCheck={false} disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)}
        lang={scriptLang(value) ?? (value ? undefined : language)} className={`${s.input} max-h-[60dvh] min-h-36 text-lg [field-sizing:content]`} />
    </div>
  );
}

/** Stops the browser from closing the page while something is not saved. */
function useLeaveWarning(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
}

type Work = Pick<TextSave, "text" | "draft"> & { status: PaperTextItem["status"] };

export function OwnerEditor({ paperId, item, language, flush, onDone, onSaved, onReload }: {
  paperId: string; item: PaperTextItem; language: string; flush: RefObject<Flush | null>;
  onDone: () => void; onSaved: () => void; onReload: () => void;
}) {
  const { t } = useTranslation();
  const begun: Work = { text: item.text, draft: item.draft, status: item.status };
  const [work, setWork] = useState(begun);
  const [state, setState] = useState<"" | "waiting" | "saving" | "saved">("");
  const [error, setError] = useState<Error | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const now = useRef(begun);
  const kept = useRef(begun);
  const revision = useRef(item.revision);
  const timer = useRef(0);
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));
  const outdated = useRef(false);

  /** One save after the other, each with the latest text. */
  const push = useCallback((finish?: "done" | "unclear") => {
    window.clearTimeout(timer.current);
    queue.current = queue.current.then(async () => {
      const { text, draft, status } = now.current;
      const same = text === kept.current.text && draft === kept.current.draft;
      if (outdated.current) return false;
      if (same && !finish) { setState((before) => before === "waiting" ? "" : before); return true; }
      const next = finish ?? (status === "open" || !same ? "started" : status);
      setState("saving");
      try {
        const answer = await papersApi.saveText(paperId, { file: item.file, text, draft, status: next, revision: revision.current });
        revision.current = answer.revision;
        kept.current = { text, draft, status: next };
        now.current = { ...now.current, status: next };
        setWork(now.current);
        setError(null);
        setState(now.current.text === text ? "saved" : "waiting");
        onSaved();
        return true;
      } catch (problem) {
        outdated.current = problem instanceof ArenaRequestError && problem.status === 409;
        setError(problem as Error);
        setState("waiting");
        // The connection may be back soon; a refused text stays refused.
        if (!(problem instanceof ArenaRequestError)) timer.current = window.setTimeout(() => void push(), RETRY);
        return false;
      }
    });
    return queue.current;
  }, [paperId, item.file, onSaved]);

  const change = (changes: Partial<Work>) => {
    now.current = { ...now.current, ...changes };
    setWork(now.current);
    setState("waiting");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void push(), PAUSE);
  };
  useEffect(() => {
    flush.current = () => push();
    const hidden = () => { if (document.visibilityState === "hidden") void push(); };
    document.addEventListener("visibilitychange", hidden);
    return () => { flush.current = null; document.removeEventListener("visibilitychange", hidden); void push(); };
  }, [flush, push]);
  useLeaveWarning(state === "waiting" || state === "saving");

  const draftText = (label: string | null) => item.drafts.find((draft) => draft.label === label)?.text ?? "";
  const swap = (label: string) => { setAsking(null); change({ draft: label || null, text: draftText(label || null) }); };
  const choose = (label: string) => {
    if (work.text && work.text !== draftText(work.draft)) setAsking(label);
    else swap(label);
  };
  const finish = async (status: "done" | "unclear") => { if (await push(status)) onDone(); };
  const busy = state === "saving";
  const { check } = item;
  return (
    <div className="space-y-4">
      {item.drafts.length > 0 && (
        <label className="flex flex-wrap items-center gap-3 text-sm font-medium">
          {t("papers.fix.begin")}
          <select className={`${s.input} w-auto`} value={asking ?? work.draft ?? NONE} onChange={(event) => choose(event.target.value)}>
            {item.drafts.map(({ label }) => <option key={label} value={label}>{t("papers.drafts.label", { letter: label })}</option>)}
            <option value={NONE}>{t("papers.fix.noDraft")}</option>
          </select>
        </label>
      )}
      {asking !== null && (
        <div role="alert" className="space-y-2 rounded-lg bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          <p>{t("papers.fix.swap")}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={s.secondary} onClick={() => setAsking(null)}>{t("papers.page.cancel")}</button>
            <button type="button" className={s.secondary} onClick={() => swap(asking)}>{t("papers.fix.swapYes")}</button>
          </div>
        </div>
      )}
      {check?.status === "differs" && (
        <div className="space-y-2 rounded-lg bg-amber-50 px-3 py-3 text-sm leading-6 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          <p className="font-medium">{t(check.text === null ? "papers.fix.otherUnclear" : "papers.fix.other", { name: check.by ?? "?" })}</p>
          {check.text !== null && (
            <>
              <p lang={scriptLang(check.text)} className="whitespace-pre-line text-base [overflow-wrap:anywhere]">{check.text}</p>
              <button type="button" className={s.secondary} onClick={() => change({ text: check.text ?? "" })}>{t("papers.fix.take")}</button>
            </>
          )}
          <p>{t("papers.fix.settle")}</p>
        </div>
      )}
      <TextField value={work.text} language={language} onChange={(text) => change({ text })} />
      <p role="status" className="min-h-6 text-sm text-neutral-600 dark:text-neutral-400">
        {state ? t(state === "saving" ? "papers.fix.saving" : state === "saved" ? "papers.fix.saved" : "papers.fix.notSaved") : t(`papers.fix.status.${work.status}`)}
      </p>
      <FormFeedback error={error} />
      {error instanceof ArenaRequestError && error.status === 409 && <button type="button" className={s.secondary} onClick={onReload}>{t("papers.fix.reload")}</button>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={s.primary} disabled={busy || !work.text.trim()} onClick={() => void finish("done")}><Check size={17} aria-hidden="true" />{t("papers.fix.done")}</button>
        <button type="button" className={s.secondary} disabled={busy} onClick={() => void finish("unclear")}><CircleHelp size={17} aria-hidden="true" />{t("papers.fix.unclear")}</button>
      </div>
    </div>
  );
}

export function CheckerEditor({ paperId, item, language, onDone, onReload }: {
  paperId: string; item: PaperTextItem; language: string; onDone: () => void; onReload: () => void;
}) {
  const { t } = useTranslation();
  const first = item.check?.text ?? item.text;
  const [text, setText] = useState(first);
  const send = useMutation({
    mutationFn: (status: "done" | "unclear") => papersApi.checkText(paperId, { file: item.file, text: status === "done" ? text : "", status, revision: item.revision }),
    onSuccess: onDone,
  });
  const settled = item.check?.status === "settled";
  useLeaveWarning(text !== first && !send.isSuccess);
  return (
    <div className="space-y-4">
      {item.status === "unclear" && <p className="text-sm font-medium">{t("papers.fix.status.unclear")}</p>}
      <TextField value={text} language={language} onChange={setText} disabled={settled} />
      {item.check && <p className="text-sm">{t(settled ? "papers.fix.check.settled" : "papers.fix.checkSent")}</p>}
      <FormFeedback error={send.error} />
      {send.error instanceof ArenaRequestError && send.error.status === 409 && <button type="button" className={s.secondary} onClick={onReload}>{t("papers.fix.reload")}</button>}
      {!settled && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={s.primary} disabled={send.isPending || !text.trim()} onClick={() => send.mutate("done")}>
            <Check size={17} aria-hidden="true" />{t(text === item.text ? "papers.fix.checkedSame" : "papers.fix.saveCheck")}
          </button>
          <button type="button" className={s.secondary} disabled={send.isPending} onClick={() => send.mutate("unclear")}><CircleHelp size={17} aria-hidden="true" />{t("papers.fix.unclear")}</button>
        </div>
      )}
    </div>
  );
}
