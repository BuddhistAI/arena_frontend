import i18n from "i18next";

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

// Names the browser's Intl.DisplayNames does not give in a UI language: the
// classical languages everywhere, and many languages in Tibetan. Drafts for
// a native speaker to check.
const UI_LANGUAGE_NAMES: Record<string, Record<string, string>> = {
    "zh-Hans": { "zh-classical": "文言文", "bo-classical": "古典藏文" },
    "zh-Hant": { "zh-classical": "文言文", "bo-classical": "古典藏文" },
    bo: {
        "zh-classical": "རྒྱ་ཡིག་རྙིང་པ།",
        "bo-classical": "ཆོས་སྐད།",
        pi: "པཱ་ལིའི་སྐད།",
        sa: "ལེགས་སྦྱར་སྐད།",
        mn: "སོག་སྐད།",
        th: "ཐའི་སྐད།",
        my: "འབར་མའི་སྐད།",
        si: "སིང་ག་ལའི་སྐད།",
        km: "ཁ་མེར་སྐད།",
        ko: "ཀོ་རི་ཡའི་སྐད།",
        vi: "ཝེ་ཏ་ནམ་སྐད།",
    },
};

const displayNames = new Map<string, Intl.DisplayNames | null>();
const intlName = (code: string, uiLanguage: string): string | undefined => {
    if (!displayNames.has(uiLanguage)) {
        try {
            displayNames.set(uiLanguage, new Intl.DisplayNames([uiLanguage], { type: "language", fallback: "none" }));
        } catch {
            displayNames.set(uiLanguage, null);
        }
    }
    try {
        return displayNames.get(uiLanguage)?.of(code) || undefined;
    } catch {
        return undefined; // not a valid language tag, e.g. "zh-classical"
    }
};

/** A content language's name in the UI language, else in English; undefined
 * for a code with no known name. */
const getLanguageName = (code: string): string | undefined => {
    const uiLanguage = i18n.language;
    if (!uiLanguage || uiLanguage === "en") return LANGUAGE_NAMES[code];
    return UI_LANGUAGE_NAMES[uiLanguage]?.[code] ?? intlName(code, uiLanguage) ?? LANGUAGE_NAMES[code];
};

export { getLanguageName };
