import { useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { contributionsApi } from "../../api/contributions";
import type { InitialInputs } from "./CreationInputs";
import { errorText, formStyles as s } from "./formUtils";
import { MAX_PASSAGE_CHARACTERS, passageFile, passageLength, readPassages, splitPassages, type Passage, type PassageFile } from "./passages";

export function PassageList({ passages }: { passages: Passage[] }) {
  const { t } = useTranslation();
  return <section aria-label={t("studioSetup.passages.listLabel")}>
    <p className="text-sm font-medium">{t("studioSetup.passages.count", { count: passages.length })}</p>
    <ol className="mt-2 max-h-96 space-y-2 overflow-y-auto">
      {passages.map(({ text, source }, index) => {
        const length = passageLength(text);
        return <li key={index} className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
          <details>
            <summary className="cursor-pointer text-sm [overflow-wrap:anywhere]">
              <span className="font-medium">{index + 1}. {source ?? t("studioSetup.passages.pasted")}</span>{" · "}
              <span className={length > MAX_PASSAGE_CHARACTERS ? "font-medium text-red-600 dark:text-red-400" : "text-neutral-600 dark:text-neutral-400"}>
                {t("studioSetup.passages.characters", { count: length })}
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
export default function PassageInputs({ value, change, reference, titled = true }: {
  value: InitialInputs; change: (value: InitialInputs) => void; reference: boolean;
  /** False where the page already names the inputs above this box. */
  titled?: boolean;
}) {
  const { t } = useTranslation();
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
    {titled && <h3 className="text-lg font-semibold">{t("studioSetup.passages.rawText")}</h3>}
    <p className={s.hint}>{t("studioSetup.passages.intro")}</p>
    {!uploaded && <label className={s.label}>{t("studioSetup.passages.paste")}
      <textarea className={`${s.input} font-bo`} rows={5} value={value.text ?? ""} onChange={event => {
        const text = event.target.value;
        const passages = splitPassages(text).map(passage => ({ text: passage, source: null }));
        change(text ? { text, ...(text.trim() && filled(passageFile(passages))) } : {});
      }} />
    </label>}
    {!value.text?.trim() && <label className={s.label}>{t("studioSetup.cases.upload_passages")}
      <input type="file" multiple className={s.input} accept=".txt,.md,.jsonl,.json,.csv"
        onChange={event => void upload([...(event.target.files ?? [])])} />
    </label>}
    <p className={s.hint}>
      <Trans i18nKey="studioSetup.passages.filesHint" values={{ max: MAX_PASSAGE_CHARACTERS }} components={{ code: <code /> }} />
    </p>
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">{t("studioSetup.passages.otherFormats")}</summary>
      <p className={s.hint}>
        <Trans i18nKey={reference ? "studioSetup.passages.otherFormatsHintWithReference" : "studioSetup.passages.otherFormatsHint"}
          components={{ code: <code /> }} />
      </p>
    </details>
    {value.busy && <p role="status">{t("studioSetup.passages.checking")}</p>}
    {value.error && <p role="alert" className="text-sm text-red-600 [overflow-wrap:anywhere] dark:text-red-400">{value.error}</p>}
    {reference && value.preview && value.preview.references < value.preview.count &&
      <p role="alert">{t("studioSetup.passages.referencesMissing")}</p>}
    {value.passages && <PassageList passages={value.passages} />}
    {(uploaded || value.text) && <button type="button" className={s.quiet} onClick={() => {
      request.current++; change({}); reset(n => n + 1);
    }}>{t("studioSetup.passages.clear")}</button>}
  </div>;
}
