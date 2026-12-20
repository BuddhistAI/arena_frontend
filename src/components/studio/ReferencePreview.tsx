import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CircleAlert, Download } from "lucide-react";
import { scriptLang } from "../../lib/script";
import { formStyles as s, type CaseKind } from "./formUtils";
import { missingReferences, sampleFile, type QuestionRow } from "./questionRows";

const SHOWN = 5;
const LISTED_MISSING = 10;

// Each question next to its reference answer, as the judge will get them,
// with the ones still missing an answer marked.
export function ReferencePreview({ rows, kind }: { rows: QuestionRow[]; kind: CaseKind }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const missing = missingReferences(rows);
  const shown = all ? rows : rows.slice(0, SHOWN);
  const listed = missing.slice(0, LISTED_MISSING).join(", ");
  return (
    <div className="space-y-2">
      <p role="status" className="text-sm font-medium">
        {t("studioSetup.referenceAnswers.summary", { context: kind, count: rows.length, withReference: rows.length - missing.length })}
      </p>
      {missing.length > 0 && (
        <p role="alert" className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            {t("studioSetup.referenceAnswers.missing", { context: kind, count: missing.length, numbers: listed })}
            {missing.length > LISTED_MISSING && ` ${t("studioSetup.referenceAnswers.andMore", { count: missing.length - LISTED_MISSING })}`}
          </span>
        </p>
      )}
      <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-700">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-xs text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
            <tr>
              <th scope="col" className="w-10 px-3 py-2 font-medium">#</th>
              <th scope="col" className="px-3 py-2 font-medium">{t("studioSetup.referenceAnswers.input", { context: kind })}</th>
              <th scope="col" className="px-3 py-2 font-medium">{t("studioSetup.referenceAnswers.reference")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700">
            {shown.map((row, index) => (
              <tr key={index} className="align-top">
                <td className="px-3 py-2 tabular-nums text-neutral-500">{index + 1}</td>
                <td lang={scriptLang(row.input)} className="px-3 py-2">
                  <span className="line-clamp-3 whitespace-pre-wrap [overflow-wrap:anywhere]">{row.input}</span>
                </td>
                <td lang={scriptLang(row.reference)} className="px-3 py-2">
                  {row.reference?.trim() ? (
                    <span className="line-clamp-3 whitespace-pre-wrap [overflow-wrap:anywhere]">{row.reference}</span>
                  ) : (
                    <span className="font-medium text-red-700 dark:text-red-400">{t("studioSetup.referenceAnswers.none")}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > SHOWN && (
        <button type="button" className={s.quiet} onClick={() => setAll((open) => !open)}>
          {all ? t("studioSetup.referenceAnswers.showFewer") : t("studioSetup.referenceAnswers.showAll", { count: rows.length })}
        </button>
      )}
    </div>
  );
}

// Two made-up rows in the shape the form expects, to fill in and upload.
export function SampleDownloads({ kind }: { kind: CaseKind }) {
  const { t } = useTranslation();
  const rows: QuestionRow[] = [1, 2].map((n) => ({
    input: t(`studioSetup.referenceAnswers.sample.input${n}`, { context: kind }),
    reference: t(`studioSetup.referenceAnswers.sample.reference${n}`, { context: kind }),
  }));
  const download = (format: "csv" | "jsonl") => {
    const file = sampleFile(format, rows);
    const url = URL.createObjectURL(new Blob([file.content], { type: file.type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span className="text-neutral-600 dark:text-neutral-300">{t("studioSetup.referenceAnswers.sampleLabel")}</span>
      {(["csv", "jsonl"] as const).map((format) => (
        <button key={format} type="button" onClick={() => download(format)}
          className="inline-flex items-center gap-1 font-medium text-primary-700 hover:underline dark:text-primary-300">
          <Download aria-hidden className="size-3.5" />
          {t(`studioSetup.referenceAnswers.sample.${format}`)}
        </button>
      ))}
    </p>
  );
}
