import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Battle } from "../../types/battle";
import NoteBox from "./NoteBox";
import NotesList from "./NotesList";

// The notes on a skipped Battle, whose responses are no longer shown. They
// can still be updated.
const SkippedNotes = ({ battle }: { battle: Battle }) => {
  const { t } = useTranslation();
  const [box, setBox] = useState<{ noteId: string; anchor: DOMRect } | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const close = useCallback(() => setBox(null), []);
  const labels = { a: t("arena.battlePage.responseA"), b: t("arena.battlePage.responseB") };
  const notes = battle.response_notes ?? [];
  const opened = notes.find((note) => note.id === box?.noteId);
  return (
    <>
      {(["a", "b"] as const).map((side) => (
        <NotesList
          key={side}
          label={labels[side]}
          notes={notes.filter((note) => note.side === side)}
          onOpen={(note, anchor) => !unsaved && setBox({ noteId: note.id, anchor })}
        />
      ))}
      {box && opened && (
        <NoteBox
          key={opened.id}
          label={labels[opened.side]}
          quote={opened.quote}
          anchor={box.anchor}
          onClose={close}
          note={opened}
          battleId={battle.id}
          onUnsaved={setUnsaved}
        />
      )}
    </>
  );
};

export default SkippedNotes;
