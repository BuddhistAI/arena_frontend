import { useMemo, useRef, useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { FileUp, Languages, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import {
  useAddArenaQuestions,
  useArenaQuestions,
  useRemoveArenaQuestion,
  useSetQuestionEnglish,
  useTranslateMissingQuestions,
} from "../hooks/useArenaQuestions";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { MAX_QUESTIONS_PER_ADD, isTranslating, type ArenaQuestion } from "../types/arenaQuestion";
import { BATTLE_INPUT_MAX_CHARACTERS } from "../types/battle";

const buttonClass =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const primaryButtonClass = `${buttonClass} bg-blue-600 text-white hover:bg-blue-700`;
const secondaryButtonClass = `${buttonClass} border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700`;
const errorClass = "text-sm text-red-600 dark:text-red-400";

// How pasted text is cut into questions.
type SplitMode = "lines" | "paragraphs";

const splitQuestions = (text: string, mode: SplitMode): string[] =>
  text
    .split(mode === "lines" ? /\r?\n/ : /\r?\n\s*\r?\n/)
    .map((question) => question.trim())
    .filter((question) => question !== "");

// A .jsonl file: one JSON object per line, the question under "text",
// "question" or "input".
const jsonlQuestions = (content: string, t: TFunction): string[] =>
  content
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .map((line, index) => {
      const row = JSON.parse(line) as Record<string, unknown>;
      const text = row.text ?? row.question ?? row.input;
      if (typeof text !== "string") {
        throw new Error(t("ui.questions.lineMissingText", { line: index + 1 }));
      }
      return text.trim();
    });

// Paste or load questions, check them, and append them in order.
function AddQuestions({ arenaChallengeId }: { arenaChallengeId: string }) {
  const { t } = useTranslation();
  const addQuestions = useAddArenaQuestions(arenaChallengeId);
  const [text, setText] = useState("");
  const [mode, setMode] = useState<SplitMode>("lines");
  const [fileError, setFileError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const questions = useMemo(() => splitQuestions(text, mode), [text, mode]);
  const tooLong = questions.filter((q) => q.length > BATTLE_INPUT_MAX_CHARACTERS).length;
  const tooMany = questions.length > MAX_QUESTIONS_PER_ADD;
  const canAdd = questions.length > 0 && tooLong === 0 && !tooMany && !addQuestions.isPending;

  const loadFile = async (file: File) => {
    setFileError(null);
    try {
      const content = await file.text();
      if (file.name.toLowerCase().endsWith(".jsonl")) {
        setText(jsonlQuestions(content, t).join("\n\n"));
        setMode("paragraphs");
      } else {
        setText(content);
      }
    } catch (error) {
      setFileError(t("arenaQuestions.fileFailed", { error: (error as Error).message }));
    }
  };

  const add = () => {
    if (!canAdd) return;
    addQuestions.mutate(questions, { onSuccess: () => setText("") });
  };

  return (
    <div className="space-y-2">
      <label
        htmlFor={`questions-${arenaChallengeId}`}
        className="block text-xs font-medium text-neutral-700 dark:text-neutral-200"
      >
        {t("arenaQuestions.addLabel")}
      </label>
      <textarea
        id={`questions-${arenaChallengeId}`}
        rows={6}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t("arenaQuestions.addPlaceholder")}
        className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-sm text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-600 dark:text-neutral-300">
        <fieldset className="flex items-center gap-3">
          <legend className="sr-only">{t("arenaQuestions.splitLegend")}</legend>
          {(["lines", "paragraphs"] as const).map((value) => (
            <label key={value} className="inline-flex items-center gap-1">
              <input
                type="radio"
                name={`split-${arenaChallengeId}`}
                checked={mode === value}
                onChange={() => setMode(value)}
              />
              {t(`arenaQuestions.split_${value}`)}
            </label>
          ))}
        </fieldset>
        <button type="button" onClick={() => fileRef.current?.click()} className={secondaryButtonClass}>
          <FileUp className="w-3.5 h-3.5" />
          {t("arenaQuestions.loadFile")}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.jsonl,text/plain"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void loadFile(file);
            event.target.value = "";
          }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-neutral-500 dark:text-neutral-400" aria-live="polite">
          {t("arenaQuestions.willAdd", { count: questions.length })}
        </p>
        <button type="button" onClick={add} disabled={!canAdd} className={primaryButtonClass}>
          {addQuestions.isPending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Plus className="w-3.5 h-3.5" />
          )}
          {t("arenaQuestions.add", { count: questions.length })}
        </button>
      </div>
      {tooLong > 0 && (
        <p role="alert" className={errorClass}>
          {t("arenaQuestions.tooLong", { count: tooLong, max: BATTLE_INPUT_MAX_CHARACTERS })}
        </p>
      )}
      {tooMany && (
        <p role="alert" className={errorClass}>
          {t("arenaQuestions.tooMany", { max: MAX_QUESTIONS_PER_ADD })}
        </p>
      )}
      {fileError && (
        <p role="alert" className={errorClass}>
          {fileError}
        </p>
      )}
      {addQuestions.isError && (
        <p role="alert" className={errorClass}>
          {addQuestions.error.message}
        </p>
      )}
    </div>
  );
}

// Tibetan script anywhere in the text: set it in the Tibetan typeface.
const TIBETAN = /[\u0F00-\u0FFF]/;

// One question as uploaded, with its English version under it: the
// translation the models are given, still translating, or why it failed.
// Admins of a Live Arena Challenge can correct the English.
function QuestionText({
  question,
  arenaChallengeId,
  editable,
}: {
  question: ArenaQuestion;
  arenaChallengeId: string;
  editable: boolean;
}) {
  const { t } = useTranslation();
  const setEnglish = useSetQuestionEnglish(arenaChallengeId);
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <div className="space-y-1">
      <p
        className={`line-clamp-2 whitespace-pre-wrap ${TIBETAN.test(question.text) ? "font-bo text-base" : ""}`}
        title={question.text}
      >
        {question.text}
      </p>
      {draft !== null ? (
        <div className="space-y-1.5">
          <textarea
            value={draft}
            rows={3}
            maxLength={BATTLE_INPUT_MAX_CHARACTERS}
            onChange={(event) => setDraft(event.target.value)}
            aria-label={t("arenaQuestions.englishFor", { number: question.number })}
            className="w-full px-2 py-1.5 border border-neutral-300 dark:border-neutral-600 rounded-md bg-white dark:bg-neutral-700 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="button"
              className={primaryButtonClass}
              disabled={draft.trim() === "" || setEnglish.isPending}
              onClick={() =>
                setEnglish.mutate(
                  { id: question.id, textEn: draft },
                  { onSuccess: () => setDraft(null) }
                )
              }
            >
              {t("arenaQuestions.saveEnglish")}
            </button>
            <button type="button" className={secondaryButtonClass} onClick={() => setDraft(null)}>
              {t("arenaQuestions.cancel")}
            </button>
          </div>
          {setEnglish.isError && (
            <p role="alert" className={errorClass}>
              {setEnglish.error.message}
            </p>
          )}
        </div>
      ) : (
        <div className="flex items-start gap-1.5 text-xs">
          {question.text_en !== null ? (
            <p className="text-neutral-600 dark:text-neutral-300 line-clamp-2" title={question.text_en}>
              <span className="font-semibold text-neutral-500">{t("ui.questions.englishTag")} </span>
              {question.text_en}
            </p>
          ) : question.text_bo ? (
            <p className="font-bo text-base text-neutral-600 dark:text-neutral-300 line-clamp-2" title={question.text_bo}>
              {question.text_bo}
            </p>
          ) : isTranslating(question) ? (
            <p className="inline-flex items-center gap-1 text-neutral-500">
              <Loader2 className="w-3 h-3 animate-spin" />
              {t("arenaQuestions.translating")}
            </p>
          ) : (
            <p className="text-red-600 dark:text-red-400" title={question.translation_error ?? ""}>
              {t("arenaQuestions.translationFailed")}
            </p>
          )}
          {editable && !question.text_bo && !isTranslating(question) && (
            <button
              type="button"
              onClick={() => setDraft(question.text_en ?? "")}
              className="shrink-0 p-0.5 rounded text-neutral-400 hover:text-blue-600"
              aria-label={t("arenaQuestions.editEnglish", { number: question.number })}
              title={t("arenaQuestions.editEnglish", { number: question.number })}
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// An Arena Challenge's preset questions: how often each has been battled
// and voted on, adding more, and deleting one no Battle was given.
const ArenaQuestions = ({ arenaChallenge }: { arenaChallenge: ArenaChallenge }) => {
  const { t } = useTranslation();
  const questions = useArenaQuestions(arenaChallenge.id);
  const removeQuestion = useRemoveArenaQuestion(arenaChallenge.id);
  const translateMissing = useTranslateMissingQuestions(arenaChallenge.id);
  const live = arenaChallenge.status === "live";

  const list = questions.data ?? [];
  const votes = list.map((q) => q.votes);
  const totalVotes = votes.reduce((sum, v) => sum + v, 0);
  const translated = list.filter((q) => q.text_en !== null || q.text_bo).length;
  const translating = list.filter(isTranslating).length;
  const missing = list.length - translated - translating;

  const remove = (id: string, number: number) => {
    if (window.confirm(t("arenaQuestions.deleteConfirm", { number }))) {
      removeQuestion.mutate(id);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        {list.length === 0 ? t("arenaQuestions.noneHint") : t("arenaQuestions.presetHint")}
      </p>

      {questions.isLoading ? (
        <p className="text-sm text-neutral-500">{t("arenaQuestions.loading")}</p>
      ) : questions.isError ? (
        <p role="alert" className={errorClass}>
          {questions.error.message}
        </p>
      ) : (
        list.length > 0 && (
          <>
            <p className="text-sm text-neutral-700 dark:text-neutral-200">
              {t("arenaQuestions.progress", {
                count: list.length,
                votes: totalVotes,
                min: Math.min(...votes),
                max: Math.max(...votes),
              })}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-50 dark:bg-neutral-800 px-3 py-2">
              <p className="inline-flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300">
                <Languages className="w-4 h-4" />
                {t("arenaQuestions.translationStatus", { translated, count: list.length })}
                {translating > 0 && ` · ${t("arenaQuestions.translatingCount", { count: translating })}`}
                {missing > 0 && ` · ${t("arenaQuestions.failedCount", { count: missing })}`}
              </p>
              {live && missing > 0 && (
                <button
                  type="button"
                  className={secondaryButtonClass}
                  disabled={translateMissing.isPending}
                  onClick={() => translateMissing.mutate()}
                >
                  {translateMissing.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Languages className="w-3.5 h-3.5" />
                  )}
                  {t("arenaQuestions.translateMissing", { count: missing })}
                </button>
              )}
            </div>
            {translateMissing.isError && (
              <p role="alert" className={errorClass}>
                {translateMissing.error.message}
              </p>
            )}
            <div className="max-h-[32rem] overflow-y-auto rounded-lg border border-neutral-200 dark:border-neutral-700">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-neutral-50 dark:bg-neutral-800 text-xs text-neutral-500 dark:text-neutral-400">
                  <tr>
                    <th scope="col" className="px-3 py-2 text-left font-medium w-12">#</th>
                    <th scope="col" className="px-3 py-2 text-left font-medium">
                      {t("arenaQuestions.question")}
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium w-20">
                      {t("arenaQuestions.battles")}
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium w-20">
                      {t("arenaQuestions.votes")}
                    </th>
                    {live && (
                      <th scope="col" className="px-3 py-2 w-12">
                        <span className="sr-only">{t("arenaQuestions.actions")}</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700">
                  {list.map((question) => (
                    <tr key={question.id} className="align-top">
                      <td className="px-3 py-2 tabular-nums text-neutral-500">{question.number}</td>
                      <td className="px-3 py-2 text-neutral-800 dark:text-neutral-100">
                        <QuestionText
                          question={question}
                          arenaChallengeId={arenaChallenge.id}
                          editable={live}
                        />
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{question.battles}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{question.votes}</td>
                      {live && (
                        <td className="px-3 py-2 text-right">
                          {question.battles === 0 && (
                            <button
                              type="button"
                              onClick={() => remove(question.id, question.number)}
                              disabled={removeQuestion.isPending}
                              className="p-1 rounded text-neutral-400 hover:text-red-600 disabled:opacity-50"
                              aria-label={t("arenaQuestions.delete", { number: question.number })}
                              title={t("arenaQuestions.delete", { number: question.number })}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )
      )}
      {removeQuestion.isError && (
        <p role="alert" className={errorClass}>
          {removeQuestion.error.message}
        </p>
      )}

      {live ? (
        <AddQuestions arenaChallengeId={arenaChallenge.id} />
      ) : (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{t("arenaQuestions.closedHint")}</p>
      )}
    </div>
  );
};

export default ArenaQuestions;
