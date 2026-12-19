// A person's scholarly background, which they add on their profile. The
// choices are stored by these ids and shown in the reader's UI language;
// school names, degrees and titles stay as written.

export const BACKGROUNDS = ["monastic", "lay", "academic", "translator", "student", "other"] as const;
export const INSTITUTIONS = ["monastic_college", "nunnery", "shedra", "university", "institute", "other"] as const;
export const TRADITIONS = [
  "geluk", "nyingma", "kagyu", "sakya", "jonang", "bon", "theravada", "chan_zen", "pure_land", "rime", "other",
] as const;
export const SCHOLAR_LANGUAGES = [
  "classical_tibetan", "modern_tibetan", "sanskrit", "pali", "classical_chinese", "modern_chinese",
  "english", "japanese", "korean", "hindi", "nepali",
] as const;
export const LEVELS = ["read", "translate", "native"] as const;
/** Offered as suggestions; any degree can be typed. */
export const DEGREE_SUGGESTIONS = ["Geshe Lharampa", "Geshe", "Khenpo", "Rabjampa", "Acharya", "Shastri", "BA", "MA", "PhD"];

export type Background = (typeof BACKGROUNDS)[number];
export type Institution = (typeof INSTITUTIONS)[number];
export type Tradition = (typeof TRADITIONS)[number];
export type ScholarLanguage = (typeof SCHOLAR_LANGUAGES)[number];
export type Level = (typeof LEVELS)[number];

export interface Education {
  institution_type: Institution | null;
  name: string;
  tradition: Tradition | null;
  degree: string | null;
}

export interface LanguageLevel {
  language: ScholarLanguage;
  level: Level;
}

export interface ScholarBackground {
  background: Background | null;
  title: string | null;
  education: Education[];
  languages: LanguageLevel[];
  /** Context tag keys. */
  expertise: string[];
  /** Shown to the managers of evaluations they review; private otherwise. */
  public: boolean;
}

export const EMPTY_BACKGROUND: ScholarBackground = {
  background: null,
  title: null,
  education: [],
  languages: [],
  expertise: [],
  public: false,
};
