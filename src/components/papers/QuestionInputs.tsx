// The questions of a paper: typed or pasted, or in a file (design:
// docs/designs/2026-12-22-papers-and-tests.md, 2). A new paper and
// "Replace the questions" use the same box.
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, KeyRound, Upload, X } from "lucide-react";
import { Link } from "react-router-dom";
import type { PaperKind } from "../../types/papers";
import { scriptLang } from "../../lib/script";
import { InfoTip } from "../ui/InfoTip";
import { formStyles as s } from "../studio/formUtils";
import { hasMedia, isProgramOnly } from "./kinds";
import { MAX_FILE_BYTES, exampleFile, joinAnswers, passagesFile, readQuestionFile, readTyped, rowProblem, rowsToFile, type PaperRow } from "./questionFiles";

const SHOWN = 3;

export interface QuestionsValue {
  text: string;
  withKey: boolean;
  file?: File;
  /** The rows of `file` as the browser read them; undefined when only the server can. */
  fileRows?: PaperRow[];
  media?: File;
}

export const noQuestions: QuestionsValue = { text: "", withKey: false };

const rowsOf = (value: QuestionsValue) => value.file ? value.fileRows : readTyped(value.text, value.withKey);

/** What is wrong with the questions, in words, or null when they can be sent. */
export function useQuestionsProblem(value: QuestionsValue, kind: PaperKind, task: string): string | null {
  const { t } = useTranslation();
  if (value.file && value.file.size > MAX_FILE_BYTES) return t("papers.create.problems.tooLarge");
  const rows = rowsOf(value);
  if (!value.file && !rows?.length) return t("papers.create.problems.none");
  if (rows && !rows.length) return t("papers.create.problems.none");
  const problem = rows && rowProblem(rows, kind, task, !value.file && value.withKey);
  if (problem) return t(`papers.create.problems.${problem.key}`, { ...problem });
  if (hasMedia(kind) && !value.media) return t("papers.create.problems.media");
  return null;
}

/** The file to send: the one that was chosen, or the typed questions. */
export const questionsFile = (value: QuestionsValue) =>
  value.file ?? rowsToFile(readTyped(value.text, value.withKey));

function saveExample(kind: PaperKind) {
  const { name, content } = exampleFile(kind);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type: "text/csv" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function FileButton({ label, accept, file, multiple, onFile }: { label: string; accept: string; file?: File; multiple?: boolean; onFile: (file?: File, all?: File[]) => void }) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div>
      <input ref={input} type="file" accept={accept} multiple={multiple} aria-label={label} tabIndex={-1} className="sr-only"
        onChange={(event) => { const all = Array.from(event.target.files ?? []); onFile(all[0], all); event.target.value = ""; }} />
      {file ? (
        <p className="flex min-h-11 items-center gap-2 rounded-lg bg-neutral-100 pl-3 text-sm dark:bg-neutral-800">
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{file.name}</span>
          <button type="button" onClick={() => onFile(undefined)} aria-label={t("studioSetup.file.remove", { name: file.name })}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700"><X size={18} aria-hidden="true" /></button>
        </p>
      ) : (
        <button type="button" className={s.secondary} onClick={() => input.current?.click()}><Upload size={17} aria-hidden="true" />{label}</button>
      )}
    </div>
  );
}

/** What the table of recordings or page images looks like: one line for each file. */
function SampleTable({ kind }: { kind: PaperKind }) {
  const { t } = useTranslation();
  const name = kind === "pages" ? "page-00" : "talk-00";
  const end = kind === "pages" ? ".jpg" : ".mp3";
  const cell = "px-3 py-2 text-left font-normal [overflow-wrap:anywhere]";
  return (
    <>
      <table className="w-full rounded-xl border border-neutral-200 bg-white text-sm dark:border-neutral-700 dark:bg-neutral-900">
        <caption className="mb-2 text-left text-sm font-medium">{t("papers.texts.sample")}</caption>
        <thead className="text-neutral-600 dark:text-neutral-400">
          <tr>{["file", "answer", "set"].map((column) => <th key={column} scope="col" className={cell}>{column}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-neutral-200 border-t border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
          {[[1, "practice"], [2, "test"]].map(([number, set]) => (
            <tr key={number}>
              <th scope="row" className={cell}>{`${name}${number}${end}`}</th>
              <td className={`${cell} text-neutral-600 dark:text-neutral-400`}>{t("papers.texts.canBeEmpty")}</td>
              <td className={cell}>{set}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">{t("papers.texts.practiceInfo")}{kind === "recordings" && ` ${t("papers.texts.length")}`}</p>
    </>
  );
}

export function QuestionInputs({ kind, task, value, onChange }: {
  kind: PaperKind;
  task: string;
  value: QuestionsValue;
  onChange: (value: QuestionsValue) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const latest = useRef<File | undefined>(undefined);
  const table = isProgramOnly(kind);
  const rows = rowsOf(value);
  const problem = useQuestionsProblem(value, kind, task);
  const started = Boolean(value.file || value.text.trim());
  const answered = rows?.filter((row) => row.answer).length ?? 0;
  const practice = rows?.filter((row) => row.set === "practice").length ?? 0;

  const passages = task === "segmentation";
  const [unread, setUnread] = useState<"text" | "answers" | null>(null);
  // The correct answers may stand in a second JSONL file, matched by id.
  const canAddAnswers = Boolean(value.file?.name.toLowerCase().endsWith(".jsonl") && rows?.length && !answered && !passages);

  const choose = async (picked?: File, all: File[] = []) => {
    latest.current = picked;
    setUnread(null);
    let file = picked;
    if (passages && all.length && all.every(({ name }) => /\.(txt|md)$/i.test(name))) {
      const made = all.reduce((sum, { size }) => sum + size, 0) > MAX_FILE_BYTES ? picked : await passagesFile(all);
      if (latest.current !== picked) return;
      if (!made) return setUnread("text");
      file = latest.current = made;
    }
    if (!file) return onChange({ ...value, file: undefined, fileRows: undefined });
    const text = file.size > MAX_FILE_BYTES ? null : await file.text().catch(() => null);
    if (latest.current !== file) return;
    onChange({ ...value, file, fileRows: text === null ? undefined : readQuestionFile(text, file.name, kind) ?? undefined });
  };

  const addAnswers = async (answers?: File) => {
    const file = value.file;
    if (!file || !answers) return;
    const joined = answers.size > MAX_FILE_BYTES ? null : joinAnswers(await file.text(), await answers.text());
    if (latest.current !== file) return;
    if (!joined) return setUnread("answers");
    void choose(new File([joined], file.name, { type: "application/jsonl" }));
  };

  return (
    <div className="space-y-3">
      {table ? (
        <>
          <p id={`${id}-table`} className="text-sm leading-6">{t(`papers.create.tables.${kind}`)}</p>
          {hasMedia(kind) && <SampleTable kind={kind} />}
        </>
      ) : !value.file && (
        <div>
          <label htmlFor={id} className={s.label}>{t(value.withKey ? "papers.create.twoColumns" : "papers.create.onePerLine")}</label>
          <textarea id={id} rows={5} className={s.input} value={value.text} lang={scriptLang(value.text)}
            onChange={(event) => onChange({ ...value, text: event.target.value })} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <FileButton label={t(hasMedia(kind) ? "papers.texts.table" : table ? "papers.create.table" : "papers.create.upload")} accept={`.csv,.tsv,.jsonl,.json,.txt${passages ? ",.md" : ""}`} multiple={passages} file={value.file} onFile={(file, all) => void choose(file, all)} />
        {canAddAnswers && <FileButton label={t("papers.create.answersFile")} accept=".jsonl" onFile={(file) => void addAnswers(file)} />}
        {hasMedia(kind) && <FileButton label={t(`papers.create.media.${kind}`)} accept=".zip" file={value.media} onFile={(media) => onChange({ ...value, media })} />}
        {!table && !value.file && (
          <button type="button" aria-pressed={value.withKey} className={`${value.withKey ? s.primary : s.secondary}`} onClick={() => onChange({ ...value, withKey: !value.withKey })}>
            <KeyRound size={17} aria-hidden="true" />{t("papers.create.addKey")}
          </button>
        )}
        {!table && <span className="-mr-2 text-sm text-neutral-600 dark:text-neutral-400">{t("papers.create.formats")}</span>}
        {!table && <InfoTip about={t("papers.create.formats")}>{t("papers.create.keyInfo")} {t("papers.create.formatsInfo")}</InfoTip>}
        <button type="button" className={s.quiet} onClick={() => saveExample(kind)}><Download size={17} aria-hidden="true" />{t("papers.create.example")}</button>
        {table && <Link to="/evaluations/help" className={s.quiet}>{t("papers.create.help")}</Link>}
      </div>
      {passages && !value.file && <p className={s.hint}>{t("papers.create.passagesHint")}</p>}
      {canAddAnswers && <p className={s.hint}>{t("papers.create.answersHint")}</p>}
      {unread && <p role="alert" className="text-sm font-medium leading-6 text-red-700 dark:text-red-400">{t(`papers.create.problems.${unread === "text" ? "notText" : "answersFile"}`)}</p>}
      <div role="status" className="space-y-2 text-sm leading-6 empty:hidden">
        {started && problem && <p className="font-medium text-red-700 dark:text-red-400">{problem}</p>}
        {value.file && !rows && !problem && <p>{t("papers.create.serverReads")}</p>}
        {started && rows && rows.length > 0 && (
          <>
            <p className="font-medium">
              {hasMedia(kind)
                ? `${t(`papers.texts.${kind}`, { count: rows.length })}, ${t("papers.texts.read", { count: answered })}${practice ? ` · ${t("papers.texts.practiceCount", { count: practice })}` : ""}`
                : <>{t("papers.create.read", { count: rows.length })}{answered > 0 && `, ${t("papers.create.readKey", { count: answered })}`}</>}
            </p>
            <ol className="space-y-1 border-l-2 border-primary-300 pl-3 dark:border-primary-700">
              {rows.slice(0, SHOWN).map((row, index) => (
                <li key={index}>
                  <span lang={scriptLang(row.question)} className="line-clamp-3 whitespace-pre-line [overflow-wrap:anywhere]">{row.question}</span>
                  {row.answer && <span lang={scriptLang(row.answer)} className="line-clamp-2 text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-400">{t("papers.create.answer")} {row.answer}</span>}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
