import type { TOptions } from "i18next";
import { useTranslation } from "react-i18next";
import type { PaperKind } from "../../types/papers";
import { getsAnswers } from "./kinds";

/** What AIs write about a paper is called an answer for questions and
 *  translations, and a draft for recordings and page images. */
export const draftWords = (kind: PaperKind) => getsAnswers(kind) ? "answers" : undefined;

/** The texts of the page, with those words. A text without an own version for
 *  answers is the same for both. */
export function useDraftWords(kind: PaperKind) {
  const { t } = useTranslation();
  return { t: (key: string, options?: TOptions): string => t(key, { context: draftWords(kind), ...options }) };
}
