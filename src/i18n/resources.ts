// Every UI string, per language, from two kinds of file in src/locales/:
//   <code>.json         the original strings, one object of namespaces
//   <code>/<area>.json  one area of the site (studio, platform…); its
//                       contents become the namespace named after the file,
//                       so src/locales/en/studio.json's "title" is t("studio.title")
// An area file may not reuse a namespace of <code>.json (locales.test.ts).
import { UI_LANGUAGE_CODES } from "./languages";

export type Strings = { [key: string]: string | Strings };

const mains = import.meta.glob<Strings>("../locales/*.json", { eager: true, import: "default" });
const areas = import.meta.glob<Strings>("../locales/*/*.json", { eager: true, import: "default" });

/** The area files of one language: namespace → strings. */
export const areaFiles = (code: string): Record<string, Strings> =>
  Object.fromEntries(
    Object.entries(areas)
      .filter(([path]) => path.startsWith(`../locales/${code}/`))
      .map(([path, strings]) => [path.slice(`../locales/${code}/`.length, -".json".length), strings]),
  );

export const mainFile = (code: string): Strings | undefined => mains[`../locales/${code}.json`];

/** All the strings of one language, or undefined when it has no file yet. */
export const stringsFor = (code: string): Strings | undefined => {
  const main = mainFile(code);
  const area = areaFiles(code);
  if (!main && !Object.keys(area).length) return undefined;
  return { ...(main ?? {}), ...area };
};

/** i18next resources for every UI language that has strings. */
export const resources = Object.fromEntries(
  UI_LANGUAGE_CODES.flatMap((code) => {
    const translation = stringsFor(code);
    return translation ? [[code, { translation }]] : [];
  }),
);
