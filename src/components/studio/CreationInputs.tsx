import { useRef, useState } from "react";
import { contributionsApi, type QuestionPreview } from "../../api/contributions";
import { useCategories } from "../../hooks/useChallenges";
import { formStyles as s, errorText } from "./formUtils";

export interface InitialInputs {
  file?: File;
  text?: string;
  preview?: QuestionPreview;
  category?: string;
  references?: File;
  media?: File;
  error?: string;
  busy?: boolean;
}

export function inputFiles(inputs: InitialInputs) {
  const files = new FormData();
  if (inputs.file) files.set("inputs_file", inputs.file);
  else files.set("inputs_file", new Blob([inputs.text ?? ""], { type: "text/plain" }), "questions.txt");
  if (inputs.category) files.set("category_id", inputs.category);
  if (inputs.references) files.set("ground_truth_file", inputs.references);
  if (inputs.media) files.set("media_archive_file", inputs.media);
  return files;
}

function ScoringInputs({ value, change }: {
  value: InitialInputs; change: (v: InitialInputs) => void;
}) {
  const categories = useCategories();
  return <>
    <p className={s.hint}>Upload matching inputs and private reference answers together, or leave both blank to save a draft. Script scoring compares submissions with the references directly. It needs no battles or judges.</p>
    <label className={s.label}>Benchmark category
      <select className={s.input} value={value.category || ""} onChange={e => change({...value, category: e.target.value})}>
        <option value="">Choose a category</option>
        {categories.data?.data.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
    </label>
    {categories.isError && <p role="alert">Could not load benchmark categories.</p>}
    <label className={s.label}>Inputs (JSONL)
      <input type="file" accept=".jsonl" className={s.input} onChange={e => change({...value, file: e.target.files?.[0]})} />
    </label>
    <label className={s.label}>Reference answers (JSONL)
      <input type="file" accept=".jsonl" className={s.input} onChange={e => change({...value, references: e.target.files?.[0]})} />
    </label>
    <label className={s.label}>Media archive (optional ZIP)
      <input type="file" accept=".zip" className={s.input} onChange={e => change({...value, media: e.target.files?.[0]})} />
    </label>
    <p className={s.hint}>One object per line. Use matching IDs in both files. Inputs need id and input, answers need id and reference.</p>
  </>;
}

export default function CreationInputs({ label, script, value, change, reference }: {
  label: string; script: boolean; value: InitialInputs;
  change: (value: InitialInputs) => void; reference: boolean;
}) {
  const [revision, reset] = useState(0);
  const request = useRef(0);
  async function preview(file?: File) {
    const current = ++request.current;
    if (!file) return change({});
    if (file.size > 2 * 1024 * 1024) return change({file, error: "Choose a file under 2 MB."});
    change({ file, busy: true });
    try {
      const result = await contributionsApi.previewQuestions(file);
      if (current === request.current) change({ file, preview: result });
    } catch (error) {
      if (current === request.current) change({ file, error: errorText(error) });
    }
  }
  return <div className="space-y-3" key={revision}>
    <h3 className="text-lg font-semibold">{label}</h3>
    {script ? <ScoringInputs value={value} change={change} /> : <>
      <p className={s.hint}>{label === "Questions" ? "Think of this as the exam paper. Each question is given to the models." : "Each example is one task for the models, such as a passage to translate."} You can also add more after saving.</p>
      {!value.file && (!reference || !!value.text) && <label className={s.label}>Paste {label.toLowerCase()} · one per line
        <textarea className={s.input} rows={3} value={value.text || ""} onChange={e => {
          const text = e.target.value;
          const lines = text.split(/\r?\n/).filter(line => line.trim());
          change({text, preview: {count: lines.length, input_chars: lines.join("").length,
            references: 0, reference_chars: 0}, error: lines.length > 1000 ? "Use up to 1,000 lines." : undefined});
        }}/>
      </label>}
      {!value.text?.trim() && <label className={s.label}>Upload {label.toLowerCase()}
        <input type="file" className={s.input} accept=".txt,.md,.json,.jsonl,.csv"
          onChange={e => void preview(e.target.files?.[0])} />
      </label>}
      <p className={s.hint}>Up to 1,000 items and 2 MB. Use one line per item in TXT or an input field in CSV, JSON or JSONL. {reference && "Include a reference field for every input."} Uploads are sent for validation. Saving adds the inputs to your draft.</p>
      {reference && value.preview && value.preview.references < value.preview.count &&
        <p role="alert">Reference-based AI voting needs one reference per input. Clear these inputs and upload a file with references.</p>}
      {value.busy && <p role="status">Checking file…</p>}
      {value.error && <p role="alert">{value.error}</p>}
      {value.file && value.error && <button type="button" className={s.secondary} onClick={() => void preview(value.file)}>Retry preview</button>}
    </>}
    {(value.file || value.text || value.references || value.media || value.category) &&
      <button type="button" className={s.quiet} onClick={() => {
        request.current++; change({}); reset(n => n+1);
      }}>Clear inputs</button>}
  </div>;
}
