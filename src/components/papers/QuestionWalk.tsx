// One question of a paper at a time, with the way to the others. Used where
// people grade answers, confirm the answer key and confirm multiple choice.
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { scriptLang } from "../../lib/script";
import { FormFeedback } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";
import { ui } from "../ui/styles";
import type { Flush } from "./TextEditor";

export interface WalkQuestion { id: string; input: string; status: string }

export function QuestionWalk<Q extends WalkQuestion>({ questions, left, status, allDone, intro, children }: {
  questions: Q[];
  /** Whether there is still work on this question. */
  left: (question: Q) => boolean;
  status: (question: Q) => string;
  allDone: string;
  intro?: ReactNode;
  children: (place: { question: Q; round: number; flush: RefObject<Flush | null>; next: () => void; reload: () => void }) => ReactNode;
}) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [round, setRound] = useState(0);
  const [finished, setFinished] = useState(false);
  const flush = useRef<Flush | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  // Chosen once: the page must not jump when the list is read again.
  const [first] = useState(() => (questions.find(left) ?? questions[0]).id);
  const asked = params.get("question");
  const current = questions.some((question) => question.id === asked) ? asked! : first;
  const place = Math.max(0, questions.findIndex((question) => question.id === current));
  const show = (question: string) => {
    setFinished(false);
    setRound((count) => count + 1);
    setParams({ question }, { replace: true });
    top.current?.focus();
    top.current?.scrollIntoView?.({ block: "start" });
  };
  const go = async (question: string) => { if (question !== current && (await flush.current?.()) !== false) show(question); };
  const next = () => {
    const later = [...questions.slice(place + 1), ...questions.slice(0, place)].find(left);
    if (later) show(later.id);
    else { setFinished(true); top.current?.scrollIntoView?.({ block: "start" }); }
  };
  const question = questions[place];
  return (
    <div className="space-y-5">
      {finished && <FormFeedback success={allDone} />}
      {intro}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={ui.muted}>{t("papers.grade.place", { place: place + 1, total: questions.length })}</p>
        <div className="flex gap-2">
          <button type="button" className={s.secondary} aria-label={t("papers.fix.previous")} disabled={place === 0} onClick={() => void go(questions[place - 1].id)}><ArrowLeft size={17} aria-hidden="true" /></button>
          <button type="button" className={s.secondary} aria-label={t("papers.fix.next")} disabled={place === questions.length - 1} onClick={() => void go(questions[place + 1].id)}><ArrowRight size={17} aria-hidden="true" /></button>
        </div>
      </div>
      <h2 ref={top} tabIndex={-1} lang={scriptLang(question.input)} className="scroll-mt-4 whitespace-pre-line text-lg font-semibold leading-8 outline-none [overflow-wrap:anywhere]">{question.input}</h2>
      {children({ question, round, flush, next, reload: () => setRound((count) => count + 1) })}
      <details className={`${ui.card} px-4`}>
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">{t("papers.grade.questions")}</summary>
        <ol className="divide-y divide-neutral-200 pb-2 dark:divide-neutral-700">
          {questions.map((entry) => (
            <li key={entry.id}>
              <button type="button" aria-current={entry.id === current ? "true" : undefined} onClick={() => void go(entry.id)}
                className="flex min-h-11 w-full items-center justify-between gap-x-4 py-2 text-left text-sm aria-[current]:font-semibold">
                <span lang={scriptLang(entry.input)} className="line-clamp-2 [overflow-wrap:anywhere]">{entry.input}</span>
                <span className="shrink-0 text-neutral-600 dark:text-neutral-400">{status(entry)}</span>
              </button>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
