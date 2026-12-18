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
