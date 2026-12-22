import { useId, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { contributionsApi, type QuestionPreview } from "../../api/contributions";
import { useCategories } from "../../hooks/useChallenges";
import { formStyles as s, errorText, type CaseKind } from "./formUtils";
import type { UsedPaper } from "../../api/examPapers";
import { ChosenPapers, PaperPicker } from "./PaperPicker";
import type { Passage } from "./passages";
import { parsePastedPairs, parseQuestionFile, type QuestionRow } from "./questionRows";
import { ReferencePreview, SampleDownloads } from "./ReferencePreview";

export interface InitialInputs {
  file?: File;
  text?: string;
  preview?: QuestionPreview;
  // The questions as read in the browser, with their reference answers: from
  // pasted spreadsheet columns (then sent as JSONL) or from the uploaded file.
  rows?: QuestionRow[];
  // The raw texts of a segmentation evaluation, already in `file`.
  passages?: Passage[];
  // Exam papers whose questions are used, in `rows` as the server gave them;
  // the server reads the questions itself when the draft is saved.
  papers?: UsedPaper[];
  repeated?: number;
  category?: string;
  references?: File;
  media?: File;
  error?: string;
  busy?: boolean;
}

function ScoringInputs({ value, change }: {
  value: InitialInputs; change: (v: InitialInputs) => void;
}) {
  const categories = useCategories();
  const { t } = useTranslation();
  return <>
    <p className={s.hint}>{t("studioSetup.scoringInputs.intro")}</p>
    <label className={s.label}>{t("studioSetup.benchmark.category")}
      <select className={s.input} value={value.category || ""} onChange={e => change({...value, category: e.target.value})}>
        <option value="">{t("studioSetup.benchmark.chooseCategory")}</option>
        {categories.data?.data.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
    </label>
    {categories.isError && <p role="alert">{t("studioSetup.scoringInputs.categoriesFailed")}</p>}
    <label className={s.label}>{t("studioSetup.scoringInputs.inputs")}
      <input type="file" accept=".jsonl" className={s.input} onChange={e => change({...value, file: e.target.files?.[0]})} />
    </label>
    <label className={s.label}>{t("studioSetup.benchmark.references")}
      <input type="file" accept=".jsonl" className={s.input} onChange={e => change({...value, references: e.target.files?.[0]})} />
    </label>
    <label className={s.label}>{t("studioSetup.scoringInputs.media")}
      <input type="file" accept=".zip" className={s.input} onChange={e => change({...value, media: e.target.files?.[0]})} />
    </label>
    <p className={s.hint}>{t("studioSetup.scoringInputs.format")}</p>
  </>;
}

// Questions with reference answers, for AI grading that gives the judge the
// accepted answer: two columns pasted from a spreadsheet, or a CSV, JSON or
// JSONL file with input and reference. Each question is shown next to its
// answer, and the ones without one are marked, before anything is saved.
function ReferenceInputs({ kind, value, change, upload }: {
  kind: CaseKind; value: InitialInputs; change: (value: InitialInputs) => void;
  upload: (file?: File) => void;
}) {
  const { t } = useTranslation();
  const hintId = useId();
  const rows = value.rows ?? (value.text?.trim() ? parsePastedPairs(value.text) : undefined);
  const paste = (text: string) => {
    if (!text.trim()) return change({ text });
    const pasted = parsePastedPairs(text);
    const answered = pasted.filter(row => row.reference);
    const empty = pasted.findIndex(row => !row.input);
    const long = pasted.findIndex(row => row.input.length > 2000 || (row.reference?.length ?? 0) > 32000);
    change({
      text, rows: pasted,
      preview: {
        count: pasted.length, input_chars: pasted.reduce((sum, row) => sum + row.input.length, 0),
        references: answered.length, reference_chars: answered.reduce((sum, row) => sum + (row.reference?.length ?? 0), 0),
      },
      error: pasted.length > 1000 ? t("studioSetup.creationInputs.tooManyLines")
        : empty >= 0 ? t("studioSetup.referenceAnswers.emptyInput", { context: kind, number: empty + 1 })
        : long >= 0 ? t("studioSetup.referenceAnswers.tooLong", { context: kind, number: long + 1 })
        : undefined,
    });
  };
  return <>
    <p className={s.hint}>{t("studioSetup.referenceAnswers.intro", { context: kind })}</p>
    {!value.file && <div>
      <label className={s.label}>{t("studioSetup.referenceAnswers.paste", { context: kind })}
        <textarea className={s.input} rows={4} value={value.text || ""} onChange={e => paste(e.target.value)}
          aria-describedby={`${hintId}-paste`}
          placeholder={t("studioSetup.referenceAnswers.pastePlaceholder", { context: kind })} />
      </label>
      <p id={`${hintId}-paste`} className={`${s.hint} mt-1`}>{t("studioSetup.referenceAnswers.pasteHint", { context: kind })}</p>
    </div>}
    {!value.text?.trim() && <div>
      <label className={s.label}>{t("studioSetup.referenceAnswers.upload")}
        <input type="file" className={s.input} accept=".csv,.json,.jsonl" onChange={e => upload(e.target.files?.[0])}
          aria-describedby={`${hintId}-upload`} />
      </label>
      <p id={`${hintId}-upload`} className={`${s.hint} mt-1`}>
        <Trans i18nKey={kind === "questions" ? "studioSetup.referenceAnswers.uploadHint_questions" : "studioSetup.referenceAnswers.uploadHint"}
          components={{ code: <code /> }} />
      </p>
    </div>}
    <SampleDownloads kind={kind} />
    <p className={s.hint}>{t("studioSetup.creationInputs.limits")}</p>
    {value.busy && <p role="status">{t("studioSetup.creationInputs.checking")}</p>}
    {value.error && <p role="alert">{value.error}</p>}
    {value.file && value.error && <button type="button" className={s.secondary} onClick={() => upload(value.file)}>{t("studioSetup.creationInputs.retryPreview")}</button>}
    {!value.busy && !value.error && rows && rows.length > 0 && <ReferencePreview rows={rows} kind={kind} />}
    {!rows && value.preview && value.preview.references < value.preview.count &&
      <p role="alert">{t("studioSetup.creationInputs.referencesMissing")}</p>}
  </>;
}

export default function CreationInputs({ kind, script, value, change, reference, titled = true, onPapers }: {
  kind: CaseKind; script: boolean; value: InitialInputs;
  change: (value: InitialInputs) => void; reference: boolean;
  /** False where the page already names the inputs above this box. */
  titled?: boolean;
  /** Set where the person may use the questions of exam papers. */
  onPapers?: (ids: string[]) => void;
}) {
  const { t } = useTranslation();
  const [revision, reset] = useState(0);
  const request = useRef(0);
  async function preview(file?: File) {
    const current = ++request.current;
    if (!file) return change({});
    if (file.size > 2 * 1024 * 1024) return change({file, error: t("studioSetup.files.tooLarge")});
    change({ file, busy: true });
    try {
      const [result, rows] = await Promise.all([
        contributionsApi.previewQuestions(file),
        file.text().then((text) => parseQuestionFile(text, file.name) ?? undefined, () => undefined),
      ]);
      if (current === request.current) change({ file, preview: result, rows });
    } catch (error) {
      if (current === request.current) change({ file, error: errorText(error) });
    }
  }
  return <div className="space-y-3" key={revision}>
    {titled && <h3 className="text-lg font-semibold">{t("studioSetup.cases.title", { context: kind })}</h3>}
    {script ? <ScoringInputs value={value} change={change} /> : reference
      ? <ReferenceInputs kind={kind} value={value} change={change} upload={file => void preview(file)} />
      : value.papers ? <ChosenPapers value={value} />
      : <>
      {onPapers && !value.file && !value.text?.trim() && !value.busy && <PaperPicker onChoose={onPapers} />}
      {!value.file && <label className={s.label}>{t("studioSetup.cases.paste", { context: kind })}
        <textarea className={s.input} rows={3} value={value.text || ""} onChange={e => {
          const text = e.target.value;
          const lines = text.split(/\r?\n/).filter(line => line.trim());
          change({text, preview: {count: lines.length, input_chars: lines.join("").length,
            references: 0, reference_chars: 0}, error: lines.length > 1000 ? t("studioSetup.creationInputs.tooManyLines") : undefined});
        }}/>
      </label>}
      {!value.text?.trim() && <label className={s.label}>{t("studioSetup.cases.upload", { context: kind })}
        <input type="file" className={s.input} accept=".txt,.md,.json,.jsonl,.csv"
          onChange={e => void preview(e.target.files?.[0])} />
      </label>}
      <p className={s.hint}>{t("studioSetup.creationInputs.limits")}</p>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">{t("studioSetup.creationInputs.formats")}</summary>
        <p className={s.hint}>
          <Trans i18nKey="studioSetup.creationInputs.formatsHint"
            components={{ code: <code /> }} />
        </p>
      </details>
      <p className="sr-only">{t("studioSetup.creationInputs.saveToKeep")}</p>
      {value.busy && <p role="status">{t("studioSetup.creationInputs.checking")}</p>}
      {value.error && <p role="alert">{value.error}</p>}
      {value.file && value.error && <button type="button" className={s.secondary} onClick={() => void preview(value.file)}>{t("studioSetup.creationInputs.retryPreview")}</button>}
    </>}
    {(value.file || value.text || value.papers || value.references || value.media || value.category) &&
      <button type="button" className={s.quiet} onClick={() => {
        request.current++; change({}); reset(n => n+1);
      }}>{t("studioSetup.creationInputs.clear")}</button>}
  </div>;
}
