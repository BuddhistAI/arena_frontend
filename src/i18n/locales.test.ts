import { describe, expect, it } from "vitest";
import { UI_LANGUAGES, detectLanguage, matchUiLanguage } from "./languages";
import { type Strings, areaFiles, mainFile, stringsFor } from "./resources";

const flatten = (tree: Strings, prefix = ""): Record<string, string> =>
  Object.entries(tree).reduce<Record<string, string>>((flat, [key, value]) => {
    const path = prefix + key;
    return typeof value === "string" ? { ...flat, [path]: value } : { ...flat, ...flatten(value, `${path}.`) };
  }, {});

const placeholders = (text: string) => [...text.matchAll(/\{\{\s*([\w.]+)[^}]*\}\}/g)].map((m) => m[1]).sort();

const english = flatten(stringsFor("en") ?? {});

describe("UI locales", () => {
  it("has strings for every UI language", () => {
    for (const { code } of UI_LANGUAGES) expect(stringsFor(code), `src/locales/${code}`).toBeDefined();
  });

  describe.each(UI_LANGUAGES)("$code", ({ code }) => {
    it("has no area file that shadows a namespace of the main file", () => {
      const main = Object.keys(mainFile(code) ?? {});
      expect(Object.keys(areaFiles(code)).filter((area) => main.includes(area))).toEqual([]);
    });
  });

  describe.each(UI_LANGUAGES.filter(({ code }) => code !== "en"))("$code", ({ code }) => {
    const translated = flatten(stringsFor(code) ?? {});

    it("has every English key, and no other", () => {
      expect(Object.keys(english).filter((key) => !(key in translated)), "missing").toEqual([]);
      expect(Object.keys(translated).filter((key) => !(key in english)), "not in English").toEqual([]);
    });

    it("keeps every {{placeholder}}", () => {
      const broken = Object.keys(english).filter(
        (key) => key in translated && placeholders(translated[key]).join() !== placeholders(english[key]).join(),
      );
      expect(broken).toEqual([]);
    });
  });
});

// A key that code asks for and no file has shows as "site.menu.home" on the page.
describe("keys in the code", () => {
  const code = import.meta.glob<string>(["../**/*.{ts,tsx}", "!../**/*.test.{ts,tsx}", "!../test/**"], { query: "?raw", import: "default", eager: true });
  it("are all in the English files", () => {
    const known = Object.keys(english);
    const missing = Object.entries(code).flatMap(([file, text]) =>
      [...text.matchAll(/\bt\(\s*"([\w-]+(?:\.[\w-]+)+)"/g)].map((match) => match[1])
        .filter((key) => !(key in english) && !known.some((name) => name.startsWith(`${key}_`) || name.startsWith(`${key}.`)))
        .map((key) => `${file}: ${key}`));
    expect(missing).toEqual([]);
  });
});

// NT, 2026-12-22: "evaluation" became "test", and the pages have new names
// (docs/designs/2026-12-22-three-steps.md). Old words must not come back.
describe("words of the three steps", () => {
  const OLD: Record<string, RegExp> = {
    en: /evaluat|Rank AI|AI test papers/i,
    bo: /དཔྱད་ཞིབ/,
    "zh-Hans": /评估|评测/,
    "zh-Hant": /評估|評測/,
  };
  it.each(UI_LANGUAGES)("$code has no old word", ({ code }) => {
    const strings = flatten(stringsFor(code) ?? {});
    expect(Object.keys(strings).filter((key) => OLD[code].test(strings[key]))).toEqual([]);
  });
});

describe("detectLanguage", () => {
  it("prefers the saved language", () => {
    expect(detectLanguage("bo", ["zh-CN"])).toBe("bo");
  });

  it("tells Traditional from Simplified Chinese", () => {
    expect(matchUiLanguage("zh-TW")).toBe("zh-Hant");
    expect(matchUiLanguage("zh-HK")).toBe("zh-Hant");
    expect(matchUiLanguage("zh-Hant-TW")).toBe("zh-Hant");
    expect(matchUiLanguage("zh-CN")).toBe("zh-Hans");
    expect(matchUiLanguage("zh")).toBe("zh-Hans");
    expect(matchUiLanguage("zh-hans")).toBe("zh-Hans");
  });

  it("takes the first browser language it supports, else English", () => {
    expect(detectLanguage(null, ["fr-FR", "bo-CN", "en"])).toBe("bo");
    expect(detectLanguage("xx", ["fr-FR"])).toBe("en");
  });
});
