import { MessageSquareText } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ResponseNote } from "../../types/battle";
import { plainQuote } from "../../utils/responseText";
import { TIBETAN } from "../ExpandedResponse";

const script = (text: string) => (TIBETAN.test(text) ? "font-bo leading-loose" : "text-sm");

// A note's comment, and what it said before if it was changed after the
// Battle (only admins get that).
export const NoteComment = ({ note }: { note: ResponseNote }) => {
  const { t } = useTranslation();
  return (
    <span className="block space-y-1 text-neutral-800 dark:text-neutral-100">
      <span className={`block whitespace-pre-wrap break-words ${script(note.comment)}`}>{note.comment}</span>
      {note.edited_after_battle && (
        <span className="block text-xs text-neutral-500 dark:text-neutral-400">
          {t("arena.responseNote.editedAfter")}
        </span>
      )}
      {note.comment_before_edit && (
        <span className="block text-neutral-600 dark:text-neutral-300">
          <span className="block text-xs font-medium">{t("arena.responseNote.before")}</span>
          <span className={`block whitespace-pre-wrap break-words ${script(note.comment_before_edit)}`}>
            {note.comment_before_edit}
          </span>
        </span>
      )}
    </span>
  );
};

// The notes on one response, each with its words; a click opens it.
const NotesList = ({
  label,
  notes,
  onOpen,
}: {
  label: string;
  notes: ResponseNote[];
  onOpen: (note: ResponseNote, anchor: DOMRect) => void;
}) => {
  const { t } = useTranslation();
  if (!notes.length) return null;
  const title = t("arena.responseNote.list", { label, count: notes.length });
  return (
    <div className="font-sans">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
        <MessageSquareText aria-hidden className="w-4 h-4" />
        {title}
      </p>
      <ul aria-label={title} className="mt-2 max-h-60 space-y-1 overflow-y-auto">
        {notes.map((note) => (
          <li key={note.id}>
            <button
              type="button"
              onClick={(event) => onOpen(note, event.currentTarget.getBoundingClientRect())}
              className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-neutral-100 dark:hover:bg-neutral-700"
            >
              <span
                className={`block truncate border-l-4 border-amber-400 pl-2 text-neutral-600 dark:text-neutral-300 ${script(note.quote)}`}
              >
                {plainQuote(note.quote)}
              </span>
              <NoteComment note={note} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default NotesList;
