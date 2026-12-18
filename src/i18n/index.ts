import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LANGUAGE, STORAGE_KEY, UI_LANGUAGE_CODES, detectLanguage } from './languages';
// A language with no strings yet shows English (locales.test.ts fails on it).
import { resources } from './resources';

const browserLanguages = navigator.languages?.length ? navigator.languages : [navigator.language];

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: detectLanguage(localStorage.getItem(STORAGE_KEY), browserLanguages),
    supportedLngs: UI_LANGUAGE_CODES,
    // A string missing in Traditional Chinese is better shown in Simplified
    // than in English.
    fallbackLng: { 'zh-Hant': ['zh-Hans', DEFAULT_LANGUAGE], default: [DEFAULT_LANGUAGE] },
    // Keep 'zh-Hans' and 'zh-Hant' whole: 'languageOnly' would cut both to 'zh'.
    load: 'currentOnly',
    nonExplicitSupportedLngs: false,
    debug: import.meta.env.DEV,
    interpolation: {
      escapeValue: false, // React already escapes
    },
    initAsync: false, // resources are bundled: ready before the first render
    react: {
      useSuspense: false,
      bindI18n: 'languageChanged loaded',
      bindI18nStore: false,
      transEmptyNodeValue: '',
      transSupportBasicHtmlNodes: true,
      transKeepBasicHtmlNodesFor: ['br', 'strong', 'i', 'p'],
    },
  });

i18n.on('languageChanged', (lng: string) => {
  localStorage.setItem(STORAGE_KEY, lng);
});

export default i18n;
