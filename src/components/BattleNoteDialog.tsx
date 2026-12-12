import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BATTLE_NOTE_MAX_CHARACTERS } from "../types/battle";

interface BattleNoteDialogProps {
  note: string;
  onSave: (note: string) => void;
  onClose: () => void;
}

// The evaluator's note on a Battle: a reason, a correction or a text
// reference, sent with their Vote or Skip. Escape or Cancel closes it
// unchanged; Clear note empties it.
const BattleNoteDialog = ({ note, onSave, onClose }: BattleNoteDialogProps) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(note);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="battle-note-title"
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-800 shadow-xl p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="battle-note-title"
              className="font-serif text-xl text-neutral-900 dark:text-neutral-100"
            >
              {t("arena.note.title")}
            </h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              {t("arena.note.question")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("arena.note.cancel")}
            className="p-1 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <textarea
          ref={textareaRef}
          value={draft}
          maxLength={BATTLE_NOTE_MAX_CHARACTERS}
          rows={5}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t("arena.note.placeholder")}
          className="w-full rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 px-3 py-2 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{t("arena.note.hint")}</p>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setDraft("")}
            disabled={draft === ""}
            className="text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:underline disabled:opacity-40 disabled:no-underline"
          >
            {t("arena.note.clear")}
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700"
            >
              {t("arena.note.cancel")}
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draft.trim());
                onClose();
              }}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700"
            >
              {t("arena.note.save")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BattleNoteDialog;
