import i18n, { type TFunction } from "i18next";
import type { ArenaChallenge, ArenaWording, PromptSource, SkillPreview } from "../types/arenaChallenge";
import { getLanguageName } from "./const";

// A language code's name, or the code itself when it has no known name.
export const languageName = (code: string) => getLanguageName(code) ?? code;

// What an Arena Challenge does, in a few words: its language pair for a
// translation one ("Tibetan → English"); "Q&A · Tibetan", or
// "Q&A · Tibetan → English" when the answers are in another language, for a
// question-answer one, and "Segmentation · Tibetan" when worded as one.
export const arenaChallengeSummary = (
  arenaChallenge: Pick<ArenaChallenge, "type" | "source_language" | "target_language">,
  t: TFunction,
  wording: ArenaWording = arenaChallenge.type
) => {
  const source = languageName(arenaChallenge.source_language);
  const target = languageName(arenaChallenge.target_language);
  if (arenaChallenge.type !== "question_answer") return `${source} → ${target}`;
  const languages =
    arenaChallenge.source_language === arenaChallenge.target_language
      ? source
      : `${source} → ${target}`;
  return `${t("arena.questionAnswer", { context: wording })} · ${languages}`;
};

// A backend time in the UI language. The backend sends UTC times without
// a zone suffix; pass `{ ..., timeZone: "UTC" }` to show the UTC date.
export const formatUtc = (utc: string, options?: Intl.DateTimeFormatOptions) =>
  new Date(/[zZ]|[+-]\d\d:\d\d$/.test(utc) ? utc : `${utc}Z`).toLocaleString(
    i18n.language || undefined,
    options
  );

// The Arena Prompt a source gives: the written text, or the imported skill's.
export const promptOf = (
  source: PromptSource,
  written: string,
  skill: Pick<SkillPreview, "prompt"> | null
) => (source === "skill" ? (skill?.prompt ?? "") : written);
