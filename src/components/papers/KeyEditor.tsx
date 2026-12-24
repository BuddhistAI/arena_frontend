// The proposed and confirmed answers to one question. Nothing is correct
// before a person says so (design: docs/designs/2026-12-25-make-the-answer-key.md).
import { useId, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArenaRequestError } from "../../api/arenaRequest";
import { papersApi } from "../../api/papers";
import { scriptLang } from "../../lib/script";
import type { AnswerGuide, KeyAnswer, KeyItem } from "../../types/papers";
import MarkdownText from "../MarkdownText";
import { FormFeedback } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";
import { ui } from "../ui/styles";

const PARTS = ["must", "wrong", "sources"] as const;
const NOTHING: AnswerGuide = { must: [], wrong: [], sources: [] };
const lines = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 20);

function Guide({ guide }: { guide: AnswerGuide }) {
  const { t } = useTranslation();
  return PARTS.filter((part) => guide[part]?.length).map((part) => (
    <div key={part} className="text-sm leading-6">
      <h4 className="font-semibold">{t(`papers.key.guide.${part}`)}</h4>
      <ul className="ml-5 list-disc">{guide[part].map((point) => <li key={point} lang={scriptLang(point)} className="[overflow-wrap:anywhere]">{point}</li>)}</ul>
    </div>
  ));
}

function Changes({ answer }: { answer: KeyAnswer }) {
  const { t } = useTranslation();
  if (!answer.changes.length) return null;
  return (
    <div className="space-y-2 rounded-lg bg-amber-50 px-3 py-3 text-sm leading-6 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      <h4 className="font-semibold">{t("papers.key.changes")}</h4>
      <ul className="space-y-2">
        {answer.changes.map((change) => (
          <li key={`${change.before} ${change.after}`} className="[overflow-wrap:anywhere]">
            <p><del lang={scriptLang(change.before)}>{change.before}</del> → <ins lang={scriptLang(change.after)} className="font-medium no-underline">{change.after || t("papers.key.leftOut")}</ins></p>
            {change.note && <p>{t("papers.key.because")} <span lang={scriptLang(change.note)}>{change.note}</span></p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Fix({ paperId, question, answer, first, onSaved, onClose }: {
  paperId: string; question: string; answer?: KeyAnswer; first: string; onSaved: (item: KeyItem) => void; onClose?: () => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const guide = answer?.guide ?? NOTHING;
  const [text, setText] = useState(answer?.text ?? first);
  const [tradition, setTradition] = useState(answer?.tradition ?? "");
  const [points, setPoints] = useState(() => Object.fromEntries(PARTS.map((part) => [part, (guide[part] ?? []).join("\n")])) as Record<(typeof PARTS)[number], string>);
  const save = useMutation({
    mutationFn: () => papersApi.confirmKey(paperId, {
      question, ...(answer && { id: answer.id, revision: answer.revision }), text: text.trim(), tradition: tradition.trim(),
      guide: { must: lines(points.must), wrong: lines(points.wrong), sources: lines(points.sources) },
    }),
    onSuccess: onSaved,
  });
  const area = `${s.input} [field-sizing:content]`;
  return (
    <form className="space-y-4" onSubmit={(event: FormEvent) => { event.preventDefault(); if (text.trim() && !save.isPending) save.mutate(); }}>
      <div>
        <label htmlFor={`${id}-text`} className={s.label}>{t("papers.page.answer")}</label>
        <textarea id={`${id}-text`} rows={4} maxLength={20000} className={area} value={text} lang={scriptLang(text)} onChange={(event) => setText(event.target.value)} />
      </div>
      <div>
        <label htmlFor={`${id}-tradition`} className={s.label}>{t("papers.key.tradition")}</label>
        <input id={`${id}-tradition`} maxLength={120} className={s.input} value={tradition} lang={scriptLang(tradition)} onChange={(event) => setTradition(event.target.value)} />
      </div>
      <fieldset className="space-y-3">
        <legend className="mb-2 font-semibold">{t("papers.key.guideTitle")}</legend>
        {PARTS.map((part) => (
          <div key={part}>
            <label htmlFor={`${id}-${part}`} className={s.label}>{t(`papers.key.guide.${part}`)}</label>
            <textarea id={`${id}-${part}`} rows={2} className={area} placeholder={t("papers.key.oneLine")} value={points[part]} lang={scriptLang(points[part])}
              onChange={(event) => setPoints({ ...points, [part]: event.target.value })} />
          </div>
        ))}
      </fieldset>
      <FormFeedback error={save.error} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={s.primary} disabled={!text.trim() || save.isPending}><Check size={17} aria-hidden="true" />{t("papers.key.save")}</button>
        {onClose && <button type="button" className={s.secondary} onClick={onClose}>{t("papers.page.cancel")}</button>}
      </div>
    </form>
  );
}

function Answer({ paperId, question, answer, owner, onSaved, onReload }: {
  paperId: string; question: string; answer: KeyAnswer; owner: boolean; onSaved: (item: KeyItem) => void; onReload: () => void;
}) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [fixing, setFixing] = useState(false);
  const yes = useMutation({
    mutationFn: () => papersApi.confirmKey(paperId, { question, id: answer.id, revision: answer.revision, text: answer.text, tradition: answer.tradition, guide: answer.guide }),
    onSuccess: onSaved,
  });
  const remove = useMutation({ mutationFn: () => papersApi.removeKeyAnswer(paperId, answer.id), onSuccess: onReload });
  const error = yes.error ?? remove.error;
  const title = answer.tradition || t("papers.page.answer");
  return (
    <section aria-labelledby={`${id}-title`} className={`${s.card} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`${id}-title`} lang={scriptLang(title)} className="font-semibold">{title}</h3>
        <span className={ui.pill}>
          {answer.status === "confirmed"
            ? t("papers.key.confirmedBy", { name: answer.confirmed_by ?? "?", date: answer.confirmed_at ? new Date(`${answer.confirmed_at.replace(/Z$/, "")}Z`).toLocaleDateString(i18n.language) : "" })
            : t("papers.key.notConfirmed")}
        </span>
      </div>
      {fixing
        ? <Fix paperId={paperId} question={question} answer={answer} first="" onSaved={onSaved} onClose={() => setFixing(false)} />
        : (
          <>
            <div lang={scriptLang(answer.text)} className="[overflow-wrap:anywhere]"><MarkdownText text={answer.text} /></div>
            <Changes answer={answer} />
            <Guide guide={answer.guide} />
            <FormFeedback error={error} />
            {error instanceof ArenaRequestError && error.status === 409 && <button type="button" className={s.secondary} onClick={onReload}>{t("papers.fix.reload")}</button>}
            <div className="flex flex-wrap gap-2">
              {answer.status === "proposed" && <button type="button" className={s.primary} disabled={yes.isPending} onClick={() => yes.mutate()}><Check size={17} aria-hidden="true" />{t("papers.key.yes")}</button>}
              <button type="button" className={s.secondary} onClick={() => setFixing(true)}><Pencil size={17} aria-hidden="true" />{t("papers.key.fix")}</button>
              {owner && <button type="button" className={s.quiet} disabled={remove.isPending} onClick={() => remove.mutate()}><Trash2 size={17} aria-hidden="true" />{t("papers.key.remove")}</button>}
            </div>
          </>
        )}
    </section>
  );
}

export function KeyEditor({ paperId, item, owner, onSaved, onReload }: {
  paperId: string; item: KeyItem; owner: boolean; onSaved: (item: KeyItem) => void; onReload: () => void;
}) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  const saved = (next: KeyItem) => { setAdding(false); onSaved(next); };
  const none = item.answers.length === 0;
  return (
    <div className="space-y-5">
      {item.answers.map((answer) => <Answer key={`${answer.id} ${answer.revision}`} paperId={paperId} question={item.id} answer={answer} owner={owner} onSaved={saved} onReload={onReload} />)}
      {adding || none ? (
        <section className={`${s.card}`}>
          <Fix paperId={paperId} question={item.id} first={none ? item.paper_answer ?? "" : ""} onSaved={saved} onClose={none ? undefined : () => setAdding(false)} />
        </section>
      ) : (
        <button type="button" className={s.secondary} onClick={() => setAdding(true)}><Plus size={17} aria-hidden="true" />{t("papers.key.another")}</button>
      )}
      {item.notes.length > 0 && (
        <details className={`${ui.card} px-4`}>
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">{t("papers.key.notes", { count: item.notes.length })}</summary>
          <ul className="space-y-3 pb-4 text-sm leading-6">
            {item.notes.map((note, place) => (
              <li key={place} className="[overflow-wrap:anywhere]">
                <span className="font-medium">{t("papers.grade.answer", { letter: note.answer })}</span>
                {note.words && <span lang={scriptLang(note.words)} className="block border-l-4 border-amber-400 pl-2 text-neutral-600 dark:text-neutral-400">{note.words}</span>}
                <span lang={scriptLang(note.note)} className="block whitespace-pre-line">{note.note}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
