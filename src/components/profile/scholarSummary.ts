import type { TFunction } from "i18next";
import { tagLabel } from "../platform/termNames";
import type { Education, ScholarBackground } from "../../types/scholar";

/** One school: "Drepung Gomang (Geshe Lharampa, Geluk)". */
const school = (t: TFunction, item: Education) => {
  const details = [item.degree, item.tradition && t(`scholar.traditions.${item.tradition}`)].filter(Boolean);
  return details.length ? `${item.name} (${details.join(", ")})` : item.name;
};

/** Lines describing a shared background, in the reader's UI language:
 *  who they are, where they studied, their languages and their topics. */
export function scholarSummary(t: TFunction, background: ScholarBackground): string[] {
  const who = [background.title, background.background && t(`scholar.backgrounds.${background.background}`)]
    .filter(Boolean)
    .join(" · ");
  const languages = background.languages
    .map((item) => `${t(`scholar.languageNames.${item.language}`)} (${t(`scholar.levels.${item.level}`)})`)
    .join(", ");
  const topics = background.expertise.map((tag) => tagLabel(tag)).join(", ");
  return [
    who,
    background.education.map((item) => school(t, item)).join("; "),
    languages && t("scholar.summary.languages", { languages }),
    topics && t("scholar.summary.expertise", { topics }),
  ].filter(Boolean) as string[];
}
