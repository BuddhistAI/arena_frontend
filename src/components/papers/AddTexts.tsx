// The correct texts of recordings or page images, added in parts (design:
// docs/designs/2026-12-24-papers-without-correct-text.md, 2). The table is
// matched by file: an empty cell changes nothing, and every file stays.
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { papersApi } from "../../api/papers";
import type { PaperDetail } from "../../types/papers";
import { FormFeedback, SubmitButton } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";
import { FileButton } from "./QuestionInputs";
import { MAX_FILE_BYTES, readQuestionFile, textChanges, type PaperRow } from "./questionFiles";

export function AddTexts({ paper, onClose }: { paper: PaperDetail; onClose: () => void }) {
  const { t } = useTranslation();
  const id = useId();
  const queryClient = useQueryClient();
  const title = useRef<HTMLHeadingElement>(null);
  const latest = useRef<File | undefined>(undefined);
  const [file, setFile] = useState<File>();
  /** Null when only the server can read the file. */
  const [rows, setRows] = useState<PaperRow[] | null>(null);
  const [note, setNote] = useState("");
  // The form opens above the questions, away from the button that opened it.
  useEffect(() => title.current?.focus(), []);

  const save = useMutation({
    mutationFn: (table: File) => papersApi.addAnswers(paper.id, table, note.trim()),
    onSuccess: () => {
      latest.current = undefined;
      setFile(undefined);
      setNote("");
      void queryClient.invalidateQueries({ queryKey: ["platform"] });
    },
  });
  const choose = async (picked?: File) => {
    latest.current = picked;
    save.reset();
    const text = picked && picked.size <= MAX_FILE_BYTES ? await picked.text().catch(() => null) : null;
    if (latest.current !== picked) return;
    setRows(picked && text !== null ? readQuestionFile(text, picked.name, paper.kind) : null);
    setFile(picked);
  };

  const result = file && rows ? textChanges(rows, paper.questions) : null;
  const changes = result && !("problem" in result) ? result : null;
  const nothing = changes !== null && !(changes.added || changes.changed || changes.moved);
  const problem = file && file.size > MAX_FILE_BYTES ? t("papers.create.problems.tooLarge")
    : result && "problem" in result ? t(`papers.create.problems.${result.problem.key}`, { ...result.problem })
    : nothing ? t("papers.texts.nothing") : null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (file && !problem && !save.isPending) save.mutate(file);
  };

  return (
    <form onSubmit={submit} aria-labelledby={`${id}-title`} className={`${s.card} space-y-3`}>
      <h2 id={`${id}-title`} ref={title} tabIndex={-1} className="text-lg font-semibold outline-none">{t(paper.has_key ? "papers.texts.correct" : "papers.texts.add")}</h2>
      <p className="text-sm leading-6">{t("papers.texts.columns")}</p>
      <p className="text-sm font-medium leading-6">{t(`papers.texts.stay.${paper.kind}`)}</p>
      <FileButton label={t("papers.texts.table")} accept=".csv,.tsv,.jsonl,.json" file={file} onFile={(picked) => void choose(picked)} />
      <div role="status" className="text-sm leading-6 empty:hidden">
        {file && !rows && !problem && <p>{t("papers.create.serverReads")}</p>}
        {changes && !nothing && (
          <p className="font-medium">
            {[
              changes.added > 0 && t("papers.texts.added", { count: changes.added }),
              changes.changed > 0 && t("papers.texts.changed", { count: changes.changed }),
              changes.moved > 0 && t("papers.texts.moved", { count: changes.moved }),
            ].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
      <div>
        <label htmlFor={`${id}-note`} className={s.label}>{t("papers.page.note")}</label>
        <input id={`${id}-note`} className={s.input} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
      </div>
      <FormFeedback error={problem ?? save.error} success={save.isSuccess ? t("papers.page.saved2") : undefined} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={save.isPending} disabled={!file || Boolean(problem)}>{t("papers.page.save")}</SubmitButton>
        <button type="button" className={s.secondary} onClick={onClose}>{t("papers.texts.close")}</button>
      </div>
    </form>
  );
}
