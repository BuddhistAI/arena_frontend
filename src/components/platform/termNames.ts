import i18n from "i18next";
import type { PlatformOptions, TermKind, TermNames } from "../../types/platform";
import { UI_LANGUAGE_CODES } from "../../i18n/languages";

// Names of tasks and tags the server sent with the options, so a task or tag
// shown without its names at hand (an evaluation card) still gets one.
const known: Record<TermKind, Map<string, TermNames>> = { task: new Map(), tag: new Map() };

export function rememberTerms(options: PlatformOptions) {
  for (const task of options.tasks) if (task.names) known.task.set(task.id, task.names);
  for (const [tag, info] of Object.entries(options.tag_terms ?? {})) known.tag.set(tag, info.names);
}

/** The names the app knows for a task or tag, if any. */
export const knownNames = (kind: TermKind, key: string): TermNames | undefined => known[kind].get(key);

/** Languages to try, in order, for a reader of ``language``: theirs, the
 * other Chinese script, English, then any. */
function preference(language: string): string[] {
  const other = language === "zh-Hans" ? "zh-Hant" : language === "zh-Hant" ? "zh-Hans" : null;
  return [...new Set([language, ...(other ? [other] : []), "en", ...UI_LANGUAGE_CODES])];
}

/** The name to show in the UI language, else in another language, else
 * ``fallback``: never blank. */
export function termName(names: TermNames | null | undefined, fallback: string, language = i18n.language): string {
  if (!names) return fallback;
  for (const code of preference(language)) if (names[code]?.trim()) return names[code]!.trim();
  return Object.values(names).find((name) => name?.trim())?.trim() ?? fallback;
}

/** The language ``termName`` picked its name from, for ``lang`` attributes. */
export function termLanguage(names: TermNames | null | undefined, language = i18n.language): string | undefined {
  if (!names) return undefined;
  return preference(language).find((code) => names[code]?.trim());
}

/** A context tag's name in the UI language. */
export const tagLabel = (tag: string, names?: TermNames | null) => termName(names ?? known.tag.get(tag), tag);

/** Text to search a term by: its key and all its names. */
export const termSearchText = (key: string, names?: TermNames | null) =>
  [key, ...Object.values(names ?? {})].filter(Boolean).join(" ");

/** For comparing names: no accents, case, extra spaces or closing Tibetan
 * punctuation. */
export function foldName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, (mark) => (/[ༀ-࿿]/u.test(mark) ? mark : ""))
    .toLocaleLowerCase()
    .replace(/[\s་།༎༔]+/gu, " ")
    .trim();
}

export interface TermCandidate {
  key: string;
  label: string;
  /** Every name it is known by, in any language, its key included. */
  names: string[];
}

/** The term one of ``typed`` names already is, and others that look alike. */
export function matchTerms(typed: TermNames, candidates: TermCandidate[]): { exact?: TermCandidate; similar: TermCandidate[] } {
  const wanted = Object.values(typed).map((name) => foldName(name ?? "")).filter(Boolean);
  if (!wanted.length) return { similar: [] };
  const exact = candidates.find((candidate) => candidate.names.some((name) => wanted.includes(foldName(name))));
  if (exact) return { exact, similar: [] };
  const similar = candidates.filter((candidate) =>
    candidate.names.some((name) => {
      const folded = foldName(name);
      return wanted.some((typedName) => Math.min(typedName.length, folded.length) >= 3 && (folded.includes(typedName) || typedName.includes(folded)));
    }),
  );
  return { similar: similar.slice(0, 3) };
}

/** Only the names that have text. */
export function filledNames(names: TermNames): TermNames {
  return Object.fromEntries(
    Object.entries(names)
      .map(([code, name]) => [code, name?.replace(/\s+/g, " ").trim() ?? ""])
      .filter(([, name]) => name),
  );
}

type Convert = (text: string) => string;
let converters: Promise<{ toTraditional: Convert; toSimplified: Convert }> | undefined;

/** Simplified ↔ Traditional Chinese, loaded the first time it is needed. */
export function chineseConverters() {
  converters ??= Promise.all([import("opencc-js/cn2t"), import("opencc-js/t2cn")]).then(([cn2t, t2cn]) => ({
    toTraditional: cn2t.Converter({ from: "cn", to: "t" }),
    toSimplified: t2cn.Converter({ from: "t", to: "cn" }),
  }));
  return converters;
}
