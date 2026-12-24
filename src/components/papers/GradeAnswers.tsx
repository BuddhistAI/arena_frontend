// One question with all its answers, each with a score, a verdict and notes on
// the wrong words (design: docs/designs/2026-12-24-grade-each-answer.md). The
// work is saved while the person does it.
import { useCallback, useId, useMemo, useRef, useState, type RefObject } from "react";
import { Check, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { papersApi } from "../../api/papers";
import { scriptLang } from "../../lib/script";
import { anchorResponseText, fromApiOffset, plainQuote, toApiOffset, type TextRange } from "../../utils/responseText";
import MarkdownText from "../MarkdownText";
import { useSelectedWords } from "../responseNotes/useSelectedWords";
import { FormFeedback } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";
import { VERDICTS, type AnswerGrade, type GradeItem, type GradeSave } from "../../types/papers";
import type { Flush } from "./TextEditor";
import { useAutosave } from "./useAutosave";

type Mark = TextRange & { key: number; note: string };
interface Work { score: string; verdict: AnswerGrade["verdict"]; note: string; marks: Mark[] }

const begin = (text: string, grade: AnswerGrade | null): Work => ({
  score: grade?.score == null ? "" : String(grade.score), verdict: grade?.verdict ?? null, note: grade?.note ?? "",
  marks: (grade?.marks ?? []).map(({ start, end, note }, key) => ({ key, note, start: fromApiOffset(text, start), end: fromApiOffset(text, end) })),
});
/** What is sent. Selected words without a note say nothing, so they stay here. */
const wire = (text: string, { score, verdict, note, marks }: Work): Omit<GradeSave, "answer" | "revision"> => ({
  score: score === "" ? null : Number(score), verdict, note: note.trim(),
  marks: marks.filter((mark) => mark.note.trim()).map((mark) => ({ start: toApiOffset(text, mark.start), end: toApiOffset(text, mark.end), note: mark.note.trim() })),
});
const complete = (work: Work) => work.score !== "" && work.verdict !== null;

function AnswerCard({ answer, work, onChange }: { answer: GradeItem["answers"][number]; work: Work; onChange: (changes: Partial<Work>) => void }) {
  const { t } = useTranslation();
  const id = useId();
  const textRef = useRef<HTMLDivElement>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const { text } = answer;
  const ranges = JSON.stringify(work.marks.map(({ key, start, end }) => ({ id: String(key), start, end })));
  const rendered = useMemo(
    () => <MarkdownText text={text} rehypePlugins={[[anchorResponseText, { source: text, highlights: JSON.parse(ranges) }]]} />,
    [text, ranges],
  );
  useSelectedWords(textRef, text, true, ({ start, end }) => {
    const key = Math.max(-1, ...work.marks.map((mark) => mark.key)) + 1;
    setFresh(key);
    onChange({ marks: [...work.marks, { key, start, end, note: "" }] });
  });
  const field = (key: number) => `${id}-mark-${key}`;
  const open = (target: EventTarget) => {
    const mark = (target as Element).closest<HTMLElement>("mark[data-notes]");
    if (mark) document.getElementById(field(Number(mark.dataset.notes!.split(" ")[0])))?.focus();
  };
  return (
    <section aria-labelledby={`${id}-title`} className={`${s.card} flex flex-col gap-4`}>
      <h3 id={`${id}-title`} className="font-semibold">{t("papers.grade.answer", { letter: answer.label })}</h3>
      <div ref={textRef} lang={scriptLang(text)} className="grow [overflow-wrap:anywhere]"
        onClick={(event) => { if (window.getSelection()?.isCollapsed !== false) open(event.target); }}
        onKeyDown={(event) => { if (event.key === "Enter") open(event.target); }}>
        {rendered}
      </div>
      {work.marks.length > 0 && (
        <ul className="space-y-3">
          {work.marks.map((mark) => {
            const quote = plainQuote(text.slice(mark.start, mark.end));
            const change = (note: string) => onChange({ marks: work.marks.map((other) => other.key === mark.key ? { ...other, note } : other) });
            return (
              <li key={mark.key} className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <label htmlFor={field(mark.key)} lang={scriptLang(quote)} className="border-l-4 border-amber-400 pl-2 text-sm [overflow-wrap:anywhere]">{quote}</label>
                  <button type="button" className={s.quiet} aria-label={t("papers.grade.removeNote", { words: quote })}
                    onClick={() => onChange({ marks: work.marks.filter((other) => other.key !== mark.key) })}><Trash2 size={16} aria-hidden="true" /></button>
                </div>
                <textarea id={field(mark.key)} rows={2} maxLength={2000} autoFocus={mark.key === fresh} className={`${s.input} [field-sizing:content]`}
                  placeholder={t("papers.grade.wrong")} value={mark.note} lang={scriptLang(mark.note)} onChange={(event) => change(event.target.value)} />
              </li>
            );
          })}
        </ul>
      )}
      <fieldset>
        <legend className="sr-only">{t("papers.grade.verdictOf", { letter: answer.label })}</legend>
        <div className="flex flex-wrap gap-2">
          {VERDICTS.map((verdict) => (
            <label key={verdict} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-neutral-300 px-3 text-sm font-medium has-checked:border-primary-600 has-checked:bg-primary-50 dark:border-neutral-600 dark:has-checked:border-primary-400 dark:has-checked:bg-primary-950/40">
              <input type="radio" name={`${id}-verdict`} checked={work.verdict === verdict} onChange={() => onChange({ verdict })} className="size-4 accent-primary-600" />
              {t(`papers.grade.verdicts.${verdict}`)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        <label htmlFor={`${id}-score`} className="text-sm font-medium">{t("papers.grade.score")}</label>
        <div className="w-20 shrink-0">
          <input id={`${id}-score`} inputMode="numeric" autoComplete="off" className={s.input} value={work.score}
            onChange={(event) => { const digits = event.target.value.replace(/\D/g, ""); onChange({ score: digits && String(Math.min(100, Number(digits))) }); }} />
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-note`} className={s.label}>{t("papers.grade.note")}</label>
        <textarea id={`${id}-note`} rows={2} maxLength={4000} className={`${s.input} [field-sizing:content]`} value={work.note} lang={scriptLang(work.note)}
          onChange={(event) => onChange({ note: event.target.value })} />
      </div>
    </section>
  );
}

export function GradeAnswers({ paperId, item, flush, onSaved, onDone, onReload }: {
  paperId: string; item: GradeItem; flush: RefObject<Flush | null>; onSaved: () => void; onDone: () => void; onReload: () => void;
}) {
  const { t } = useTranslation();
  const [work, setWork] = useState(() => Object.fromEntries(item.answers.map((answer) => [answer.id, begin(answer.text, answer.grade)])));
  const now = useRef(work);
  // What the site has: the revision, and the grade as it was sent.
  const [kept] = useState(() => new Map(item.answers.map((answer) =>
    [answer.id, { revision: answer.grade?.revision ?? 0, grade: JSON.stringify(wire(answer.text, begin(answer.text, answer.grade))) }])));
  const send = useCallback(() => {
    const changed = item.answers.map((answer) => ({ id: answer.id, grade: wire(answer.text, now.current[answer.id]) }))
      .filter(({ id, grade }) => JSON.stringify(grade) !== kept.get(id)!.grade);
    if (!changed.length) return null;
    return papersApi.saveGrades(paperId, { question: item.id, grades: changed.map(({ id, grade }) => ({ answer: id, ...grade, revision: kept.get(id)!.revision })) })
      .then((saved) => {
        for (const { id, grade } of changed) kept.set(id, { revision: saved.answers.find((answer) => answer.id === id)?.grade?.revision ?? 0, grade: JSON.stringify(grade) });
        onSaved();
      });
  }, [item, kept, onSaved, paperId]);
  const { state, error, touch, push, outdated } = useAutosave(send, flush);
  const change = (id: string, changes: Partial<Work>) => {
    now.current = { ...now.current, [id]: { ...now.current[id], ...changes } };
    setWork(now.current);
    touch();
  };
  const left = item.answers.filter((answer) => !complete(work[answer.id])).length;
  return (
    <div className="space-y-5">
      <p className="text-sm leading-6">{t("papers.grade.how")}</p>
      <div className="grid gap-5 lg:grid-cols-2">
        {item.answers.map((answer) => <AnswerCard key={answer.id} answer={answer} work={work[answer.id]} onChange={(changes) => change(answer.id, changes)} />)}
      </div>
      <FormFeedback error={error} />
      {outdated && <button type="button" className={s.secondary} onClick={onReload}>{t("papers.fix.reload")}</button>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className={s.primary} disabled={left > 0 || state === "saving"} onClick={() => void push().then((saved) => { if (saved) onDone(); })}>
          <Check size={17} aria-hidden="true" />{t("papers.fix.done")}
        </button>
        <p role="status" className="min-h-6 text-sm text-neutral-600 dark:text-neutral-400">
          {[left > 0 && t("papers.grade.left", { count: left }), state && t(state === "saving" ? "papers.fix.saving" : state === "saved" ? "papers.fix.saved" : "papers.fix.notSaved")].filter(Boolean).join(" · ")}
        </p>
      </div>
    </div>
  );
}
