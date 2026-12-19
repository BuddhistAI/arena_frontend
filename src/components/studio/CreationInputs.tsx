import { useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { contributionsApi, type QuestionPreview } from "../../api/contributions";
import { useCategories } from "../../hooks/useChallenges";
import { formStyles as s, errorText, type CaseKind } from "./formUtils";
import type { Passage } from "./passages";

export interface InitialInputs {
  file?: File;
  text?: string;
  preview?: QuestionPreview;
  // The raw texts of a segmentation evaluation, already in `file`.
  passages?: Passage[];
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

export default function CreationInputs({ kind, script, value, change, reference, titled = true }: {
  kind: CaseKind; script: boolean; value: InitialInputs;
  change: (value: InitialInputs) => void; reference: boolean;
  /** False where the page already names the inputs above this box. */
  titled?: boolean;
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
      const result = await contributionsApi.previewQuestions(file);
      if (current === request.current) change({ file, preview: result });
    } catch (error) {
      if (current === request.current) change({ file, error: errorText(error) });
    }
  }
  return <div className="space-y-3" key={revision}>
    {titled && <h3 className="text-lg font-semibold">{t("studioSetup.cases.title", { context: kind })}</h3>}
    {script ? <ScoringInputs value={value} change={change} /> : <>
      {!value.file && (!reference || !!value.text) && <label className={s.label}>{t("studioSetup.cases.paste", { context: kind })}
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
      <p className={s.hint}>{reference ? t("studioSetup.creationInputs.limitsWithReference") : t("studioSetup.creationInputs.limits")}</p>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">{t("studioSetup.creationInputs.formats")}</summary>
        <p className={s.hint}>
          <Trans i18nKey={reference ? "studioSetup.creationInputs.formatsHintWithReference" : "studioSetup.creationInputs.formatsHint"}
            components={{ code: <code /> }} />
        </p>
      </details>
      <p className="sr-only">{t("studioSetup.creationInputs.saveToKeep")}</p>
      {reference && value.preview && value.preview.references < value.preview.count &&
        <p role="alert">{t("studioSetup.creationInputs.referencesMissing")}</p>}
      {value.busy && <p role="status">{t("studioSetup.creationInputs.checking")}</p>}
      {value.error && <p role="alert">{value.error}</p>}
      {value.file && value.error && <button type="button" className={s.secondary} onClick={() => void preview(value.file)}>{t("studioSetup.creationInputs.retryPreview")}</button>}
    </>}
    {(value.file || value.text || value.references || value.media || value.category) &&
      <button type="button" className={s.quiet} onClick={() => {
        request.current++; change({}); reset(n => n+1);
      }}>{t("studioSetup.creationInputs.clear")}</button>}
  </div>;
}
