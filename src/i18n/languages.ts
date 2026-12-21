// The UI languages: the one place to add a language. Each needs a matching
// src/locales/<code>.json with every key of en.json (locales.test.ts checks).
//
// This is only the language of the interface. An Arena Challenge's content
// (name, description, questions) stays in the language it was written in,
// its source language, whatever the reader's UI language.

export interface UiLanguage {
  /** i18next code, also set as <html lang>. */
  code: string;
  /** The name in the language itself, as the switcher shows it. */
  nativeName: string;
  /** A few characters, for the header on narrow screens. */
  shortName: string;
  /** The name in English, shown small under the native name in the language menu. */
  englishName: string;
  /** Class put on <body> while the language is on, for scripts that need their own font. */
  fontClass?: string;
}

export const UI_LANGUAGES: readonly UiLanguage[] = [
  { code: "en", nativeName: "English", shortName: "EN", englishName: "English" },
  { code: "bo", nativeName: "བོད་ཡིག", shortName: "བོད", englishName: "Tibetan", fontClass: "font-monlam" },
  { code: "zh-Hans", nativeName: "简体中文", shortName: "简", englishName: "Chinese (Simplified)" },
  { code: "zh-Hant", nativeName: "繁體中文", shortName: "繁", englishName: "Chinese (Traditional)" },
];

export const DEFAULT_LANGUAGE = "en";

export const UI_LANGUAGE_CODES = UI_LANGUAGES.map((language) => language.code);

export const findUiLanguage = (code: string | undefined): UiLanguage | undefined =>
  UI_LANGUAGES.find((language) => language.code === code);

// Chinese tags name a region or a script, never both reliably: zh-TW, zh-HK
// and zh-MO read Traditional, zh, zh-CN and zh-SG Simplified.
const TRADITIONAL_CHINESE = /^zh-(hant|tw|hk|mo)\b/i;

/** The UI language for a browser or saved language tag, if there is one. */
export const matchUiLanguage = (tag: string | null | undefined): string | undefined => {
  if (!tag) return undefined;
  const exact = UI_LANGUAGES.find((language) => language.code.toLowerCase() === tag.toLowerCase());
  if (exact) return exact.code;
  const base = tag.split("-")[0].toLowerCase();
  if (base === "zh") return TRADITIONAL_CHINESE.test(tag) ? "zh-Hant" : "zh-Hans";
  return findUiLanguage(base)?.code;
};

export const STORAGE_KEY = "i18nextLng";

/** The saved choice first, then the browser's languages in order, else English. */
export const detectLanguage = (
  saved: string | null,
  browserLanguages: readonly string[],
): string => {
  for (const tag of [saved, ...browserLanguages]) {
    const match = matchUiLanguage(tag);
    if (match) return match;
  }
  return DEFAULT_LANGUAGE;
};
