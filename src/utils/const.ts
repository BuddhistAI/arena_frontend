// Names for showing a stored language code. The languages a form offers come
// from the backend (GET /platform/options), not from here.
const LANGUAGE_NAMES: Record<string, string> = {
    bo: "Tibetan",
    en: "English",
    zh: "Chinese",
    es: "Spanish",
    fr: "French",
    de: "German",
    ja: "Japanese",
    ko: "Korean",
    hi: "Hindi",
    ar: "Arabic",
    pt: "Portuguese",
    ru: "Russian",
    it: "Italian",
    nl: "Dutch",
    sv: "Swedish",
    no: "Norwegian",
    da: "Danish",
    fi: "Finnish",
    pl: "Polish",
    tr: "Turkish",
    th: "Thai",
    vi: "Vietnamese",
    pi: "Pāli",
    sa: "Sanskrit",
    my: "Burmese",
    si: "Sinhala",
    km: "Khmer",
    mn: "Mongolian",
    dz: "Dzongkha",
    ne: "Nepali",
    "zh-classical": "Classical Chinese",
    "bo-classical": "Classical Tibetan",
}

const getLanguageName = (code: string): string | undefined => LANGUAGE_NAMES[code];

export { getLanguageName };
