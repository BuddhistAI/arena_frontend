import i18n from "i18next";

// Names for showing a stored language code, in the UI language, from
// src/locales/<language>/languageNames.json. Not Intl.DisplayNames: browsers
// ship only part of its data (Chrome has no name for Tibetan, Pāli or
// Dzongkha, and none at all in Tibetan). The languages a form offers come
// from the backend (GET /platform/options), not from here.
const getLanguageName = (code: string): string | undefined => {
    const key = `languageNames.${code}`;
    return code && i18n.exists(key) ? i18n.t(key) : undefined;
};

export { getLanguageName };
