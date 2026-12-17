import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAddResponseNote, useDeleteResponseNote, useUpdateResponseNote } from "../../hooks/useBattles";
import {
  RESPONSE_NOTE_MAX_CHARACTERS,
  type ResponseNote,
  type ResponseNoteCreate,
} from "../../types/battle";
import { plainQuote } from "../../utils/responseText";
import { TIBETAN } from "../ExpandedResponse";
import { NoteComment } from "./NotesList";

const MARGIN = 12;

const buttonClass = "px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50";

interface NoteFormProps {
  battleId: string;
  // The note to update, or the words to write a new one on.
  note?: ResponseNote;
  selection?: Omit<ResponseNoteCreate, "comment">;
  // False once the Battle is voted on or skipped.
  open: boolean;
  onUnsaved: (unsaved: boolean) => void;
  onClose: () => void;
}

const NoteForm = ({ battleId, note, selection, open, onUnsaved, onClose }: NoteFormProps) => {
  const { t } = useTranslation();
  const saved = note?.comment ?? "";
  const [comment, setComment] = useState(saved);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const add = useAddResponseNote(battleId);
  const update = useUpdateResponseNote(battleId);
  const remove = useDeleteResponseNote(battleId);
  const busy = add.isPending || update.isPending || remove.isPending;
  const error = add.error ?? update.error ?? remove.error;
  const unsaved = busy || comment.trim() !== saved;

  // Ready to type, after what the note already says.
  useEffect(() => {
    const textarea = textareaRef.current!;
    textarea.focus({ preventScroll: true });
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  }, []);
  useEffect(() => {
    onUnsaved(unsaved);
    return () => onUnsaved(false);
  }, [unsaved, onUnsaved]);

  const save = () => {
    const text = comment.trim();
    if (note) update.mutate({ noteId: note.id, comment: text }, { onSuccess: onClose });
    else if (selection) add.mutate({ ...selection, comment: text }, { onSuccess: onClose });
  };

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <textarea
        ref={textareaRef}
        value={comment}
        maxLength={RESPONSE_NOTE_MAX_CHARACTERS}
        rows={3}
        aria-label={t("arena.responseNote.comment")}
        placeholder={t("arena.responseNote.placeholder")}
        onChange={(event) => setComment(event.target.value)}
        className={`w-full rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 px-3 py-2 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
          TIBETAN.test(comment) ? "font-bo leading-loose" : "text-sm"
        }`}
      />
      {!open && <p className="text-xs text-neutral-500 dark:text-neutral-400">{t("arena.responseNote.lateHint")}</p>}
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error.message}
        </p>
      )}
      <div className="flex items-center justify-end gap-2">
        {note && open && (
          <button
            type="button"
            disabled={busy}
            onClick={() => remove.mutate(note.id, { onSuccess: onClose })}
            className={`${buttonClass} mr-auto text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40`}
          >
            {t("arena.responseNote.delete")}
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className={`${buttonClass} text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700`}
        >
          {t("arena.responseNote.cancel")}
        </button>
        <button
          type="submit"
          disabled={busy || !comment.trim() || comment.trim() === saved}
          className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
        >
          {t(note ? "arena.responseNote.update" : "arena.responseNote.save")}
        </button>
      </div>
    </form>
  );
};

const CopyButton = ({ text }: { text: string }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const Icon = copied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}
      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700"
    >
      <Icon aria-hidden className="w-3.5 h-3.5" />
      {t(copied ? "arena.responseNote.copied" : "arena.responseNote.copy")}
    </button>
  );
};

interface NoteBoxProps extends Partial<NoteFormProps> {
  label: string;
  quote: string;
  // Where the words are on screen: the box opens under them, or over them
  // where there is no room.
  anchor: DOMRect;
  onClose: () => void;
}

// A small box beside the selected or highlighted words, to write, update or
// (without a battleId: for admins) read a note on them. Escape closes it; so
// does a click elsewhere, unless there is something unsaved in it.
const NoteBox = ({ label, quote, anchor, onClose, battleId, note, selection, open = false, onUnsaved }: NoteBoxProps) => {
  const { t } = useTranslation();
  const boxRef = useRef<HTMLDivElement>(null);
  const unsavedRef = useRef(false);
  const [place, setPlace] = useState({ left: MARGIN, top: MARGIN });
  const [reportUnsaved] = useState(() => (unsaved: boolean) => {
    unsavedRef.current = unsaved;
    onUnsaved?.(unsaved);
  });

  useLayoutEffect(() => {
    const box = boxRef.current!;
    const within = (value: number, max: number) => Math.max(MARGIN, Math.min(value, max - MARGIN));
    const below = anchor.bottom + MARGIN;
    const above = anchor.top - MARGIN - box.offsetHeight;
    const top = below + box.offsetHeight > window.innerHeight - MARGIN && above >= MARGIN ? above : below;
    setPlace({
      left: within(anchor.left, window.innerWidth - box.offsetWidth),
      top: within(top, window.innerHeight - box.offsetHeight),
    });
  }, [anchor]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!unsavedRef.current && !boxRef.current?.contains(event.target as Node)) onClose();
    };
    // Caught before the full-screen response, which Escape closes too.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [onClose]);

  const words = plainQuote(quote);
  let body: ReactNode = null;
  if (battleId)
    body = <NoteForm {...{ battleId, note, selection, open, onClose }} onUnsaved={reportUnsaved} />;
  else if (note) body = <NoteComment note={note} />;

  return createPortal(
    <div
      ref={boxRef}
      role="dialog"
      aria-label={t("arena.responseNote.on", { label })}
      style={place}
      className="fixed z-[60] w-[26rem] max-w-[calc(100vw-1.5rem)] space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-4 shadow-xl"
    >
      <div className="flex items-center gap-1">
        <h3 className="mr-auto text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          {t("arena.responseNote.on", { label })}
        </h3>
        <CopyButton text={words} />
        <button
          type="button"
          onClick={onClose}
          aria-label={t("arena.responseNote.close")}
          className="p-1 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-700"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <blockquote
        className={`max-h-24 overflow-y-auto whitespace-pre-wrap border-l-4 border-amber-400 pl-3 text-neutral-700 dark:text-neutral-200 ${
          TIBETAN.test(words) ? "font-bo leading-loose" : "text-sm"
        }`}
      >
        {words}
      </blockquote>
      {body}
    </div>,
    document.body
  );
};

export default NoteBox;
