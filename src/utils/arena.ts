import { getLanguageName } from "./const";

// A language code's name, or the code itself when it is not in LANGUAGES.
export const languageName = (code: string) => getLanguageName(code) ?? code;

// A backend time in the user's locale. The backend sends UTC times without
// a zone suffix; pass `{ ..., timeZone: "UTC" }` to show the UTC date.
export const formatUtc = (utc: string, options?: Intl.DateTimeFormatOptions) =>
  new Date(/[zZ]|[+-]\d\d:\d\d$/.test(utc) ? utc : `${utc}Z`).toLocaleString(
    undefined,
    options
  );
