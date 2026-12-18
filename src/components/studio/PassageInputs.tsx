import { useRef, useState } from "react";
import { contributionsApi } from "../../api/contributions";
import type { InitialInputs } from "./CreationInputs";
import { errorText, formStyles as s } from "./formUtils";
import { MAX_PASSAGE_CHARACTERS, passageFile, passageLength, readPassages, splitPassages, type Passage, type PassageFile } from "./passages";

export function PassageList({ passages }: { passages: Passage[] }) {
  return <section aria-label="Passages to segment">
    <p className="text-sm font-medium">{passages.length.toLocaleString()} {passages.length === 1 ? "passage" : "passages"}</p>
    <ol className="mt-2 max-h-96 space-y-2 overflow-y-auto">
      {passages.map(({ text, source }, index) => {
        const length = passageLength(text);
        return <li key={index} className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
          <details>
            <summary className="cursor-pointer text-sm [overflow-wrap:anywhere]">
              <span className="font-medium">{index + 1}. {source ?? "Pasted text"}</span>{" · "}
              <span className={length > MAX_PASSAGE_CHARACTERS ? "font-medium text-red-600 dark:text-red-400" : "text-neutral-600 dark:text-neutral-400"}>
                {length.toLocaleString()} characters
              </span>
            </summary>
            <p className="mt-2 whitespace-pre-wrap font-bo leading-loose [overflow-wrap:anywhere]">{text}</p>
          </details>
        </li>;
      })}
    </ol>
  </section>;
}

/** The raw texts of a segmentation evaluation, pasted or uploaded. */
export default function PassageInputs({ value, change, reference }: {
  value: InitialInputs; change: (value: InitialInputs) => void; reference: boolean;
}) {
  const [revision, reset] = useState(0);
  const request = useRef(0);
  const filled = ({ file, passages, error }: PassageFile): InitialInputs => ({
    file, passages, error,
    preview: passages && {
      count: passages.length, input_chars: passages.reduce((sum, { text }) => sum + passageLength(text), 0),
      references: 0, reference_chars: 0,
    },
  });
  async function upload(files: File[]) {
    const current = ++request.current;
    if (!files.length) return change({});
    change({ busy: true });
    const read = await readPassages(files);
    let next = filled(read);
    if (read.file && !read.passages) {
      try {
        next = { file: read.file, preview: await contributionsApi.previewQuestions(read.file) };
      } catch (error) {
        next = { error: errorText(error) };
      }
    }
    if (current === request.current) change(next);
  }
  const uploaded = value.text === undefined && Boolean(value.file || value.passages || value.busy || value.error);
  return <div className="space-y-3" key={revision}>
    <h3 className="text-lg font-semibold">Raw text to segment</h3>
    <p className={s.hint}>Add the text before segmentation. Each passage is kept as written, and evaluators vote once on each.</p>
    {!uploaded && <label className={s.label}>Paste a passage
      <textarea className={`${s.input} font-bo`} rows={5} value={value.text ?? ""} onChange={event => {
        const text = event.target.value;
        const passages = splitPassages(text).map(passage => ({ text: passage, source: null }));
        change(text ? { text, ...(text.trim() && filled(passageFile(passages))) } : {});
      }} />
    </label>}
    {!value.text?.trim() && <label className={s.label}>Upload passages
      <input type="file" multiple className={s.input} accept=".txt,.md,.jsonl,.json,.csv"
        onChange={event => void upload([...(event.target.files ?? [])])} />
    </label>}
    <p className={s.hint}>One TXT or Markdown file is one passage. To put several in one file, separate them with a line of <code>---</code>. Up to {MAX_PASSAGE_CHARACTERS.toLocaleString()} characters each.</p>
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">Other file formats</summary>
      <p className={s.hint}>In CSV, JSON or JSONL, use an <code>input</code> field{reference && <> and a <code>reference</code> field</>}, one passage per row.</p>
    </details>
    {value.busy && <p role="status">Checking files…</p>}
    {value.error && <p role="alert" className="text-sm text-red-600 [overflow-wrap:anywhere] dark:text-red-400">{value.error}</p>}
    {reference && value.preview && value.preview.references < value.preview.count &&
      <p role="alert">Reference-based AI voting needs one reference per passage. Upload a CSV, JSON or JSONL file with references.</p>}
    {value.passages && <PassageList passages={value.passages} />}
    {(uploaded || value.text) && <button type="button" className={s.quiet} onClick={() => {
      request.current++; change({}); reset(n => n + 1);
    }}>Clear passages</button>}
  </div>;
}
