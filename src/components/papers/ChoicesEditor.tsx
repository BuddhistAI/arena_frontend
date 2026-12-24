// The multiple-choice questions made from one open question. A person
// confirms each one (design: docs/designs/2026-12-25-multiple-choice.md).
import { useId, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, Trash2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArenaRequestError } from "../../api/arenaRequest";
import { papersApi } from "../../api/papers";
import { scriptLang } from "../../lib/script";
import type { ChoiceQuestion, ChoicesItem } from "../../types/papers";
import MarkdownText from "../MarkdownText";
import { FormFeedback } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";
import { ui } from "../ui/styles";

const FEWEST = 3;

function Question({ paperId, question, owner, number, onSaved, onReload }: {
  paperId: string; question: ChoiceQuestion; owner: boolean; number: number; onSaved: (item: ChoicesItem) => void; onReload: () => void;
}) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [text, setText] = useState(question.text);
  const [point, setPoint] = useState(question.point);
  const [choices, setChoices] = useState(question.choices);
  const confirm = useMutation({
    mutationFn: () => papersApi.confirmChoices(paperId, { id: question.id, revision: question.revision, text: text.trim(), point: point.trim(), choices: choices.map((choice) => ({ id: choice.id, text: choice.text.trim() })) }),
    onSuccess: onSaved,
  });
  const remove = useMutation({ mutationFn: () => papersApi.removeChoices(paperId, question.id), onSuccess: onReload });
  const changed = text !== question.text || point !== question.point || choices.length !== question.choices.length || choices.some((choice, place) => choice.text !== question.choices[place].text);
  const complete = text.trim() && point.trim() && choices.every((choice) => choice.text.trim());
  const confirmed = question.status === "confirmed";
  const error = confirm.error ?? remove.error;
  const area = `${s.input} [field-sizing:content]`;
  return (
    <form aria-label={t("papers.choices.question", { number })} className={`${s.card} space-y-4`}
      onSubmit={(event: FormEvent) => { event.preventDefault(); if (complete && !confirm.isPending) confirm.mutate(); }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{t("papers.choices.question", { number })}</h3>
        <span className={ui.pill}>
          {confirmed ? t("papers.key.confirmedBy", { name: question.confirmed_by ?? "?", date: question.confirmed_at ? new Date(`${question.confirmed_at.replace(/Z$/, "")}Z`).toLocaleDateString(i18n.language) : "" })
            : t("papers.key.notConfirmed")}
        </span>
      </div>
      {question.giveaway && (
        <p className={`text-sm leading-6 ${question.giveaway.gives_away ? "rounded-lg bg-amber-50 px-3 py-2 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300" : ""}`}>
          {t(question.giveaway.gives_away ? "papers.choices.tooEasy" : "papers.choices.notGuessed", { right: question.giveaway.right, asked: question.giveaway.asked })}
        </p>
      )}
      <div>
        <label htmlFor={`${id}-point`} className={s.label}>{t("papers.choices.point")}</label>
        <input id={`${id}-point`} maxLength={1000} className={s.input} value={point} lang={scriptLang(point)} onChange={(event) => setPoint(event.target.value)} />
      </div>
      <div>
        <label htmlFor={`${id}-text`} className={s.label}>{t("papers.choices.text")}</label>
        <textarea id={`${id}-text`} rows={2} maxLength={2000} className={area} value={text} lang={scriptLang(text)} onChange={(event) => setText(event.target.value)} />
      </div>
      <ol className="space-y-4">
        {choices.map((choice, place) => {
          const letter = String.fromCharCode(65 + place);
          return (
            <li key={choice.id}>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`${id}-${choice.id}`} className={`${s.label} flex items-center gap-2`}>
                  {choice.correct ? <Check size={17} aria-hidden="true" className="text-green-700 dark:text-green-400" /> : <X size={17} aria-hidden="true" className="text-red-700 dark:text-red-400" />}
                  {t(choice.correct ? "papers.choices.right" : "papers.choices.wrong", { letter })}
                </label>
                {!choice.correct && choices.length > FEWEST && (
                  <button type="button" className={s.quiet} aria-label={t("papers.choices.removeChoice", { letter })} onClick={() => setChoices(choices.filter((other) => other !== choice))}><Trash2 size={17} aria-hidden="true" /></button>
                )}
              </div>
              <textarea id={`${id}-${choice.id}`} rows={1} maxLength={1000} className={area} value={choice.text} lang={scriptLang(choice.text)} aria-describedby={choice.said ? `${id}-${choice.id}-said` : undefined}
                onChange={(event) => setChoices(choices.map((other) => other.id === choice.id ? { ...other, text: event.target.value } : other))} />
              {choice.said && (
                <p id={`${id}-${choice.id}-said`} className="mt-1 text-sm leading-6 text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-400">
                  {t("papers.choices.said", { letter: choice.answer ?? "?" })} <q lang={scriptLang(choice.said)}>{choice.said}</q>
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <FormFeedback error={error} />
      {error instanceof ArenaRequestError && error.status === 409 && <button type="button" className={s.secondary} onClick={onReload}>{t("papers.fix.reload")}</button>}
      <div className="flex flex-wrap gap-2">
        {(!confirmed || changed) && <button type="submit" className={s.primary} disabled={!complete || confirm.isPending}><Check size={17} aria-hidden="true" />{t(changed ? "papers.choices.saveChanged" : "papers.key.yes")}</button>}
        {owner && <button type="button" className={s.quiet} disabled={remove.isPending} onClick={() => remove.mutate()}><Trash2 size={17} aria-hidden="true" />{t("papers.choices.removeQuestion")}</button>}
      </div>
    </form>
  );
}

export function ChoicesEditor({ paperId, item, owner, onSaved, onReload }: {
  paperId: string; item: ChoicesItem; owner: boolean; onSaved: (item: ChoicesItem) => void; onReload: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-5">
      <section aria-label={t("papers.page.answer")} className="space-y-2 text-sm leading-6">
        <h3 className="font-semibold">{t("papers.page.answer")}</h3>
        {item.accepted.map((answer) => (
          <div key={answer.text} lang={scriptLang(answer.text)} className="[overflow-wrap:anywhere]">
            {answer.tradition && <p className="font-medium">{answer.tradition}</p>}
            <MarkdownText text={answer.text} />
          </div>
        ))}
      </section>
      {item.questions.map((question, place) => <Question key={`${question.id} ${question.revision}`} paperId={paperId} question={question} owner={owner} number={place + 1} onSaved={onSaved} onReload={onReload} />)}
    </div>
  );
}
