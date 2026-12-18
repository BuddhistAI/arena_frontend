import { afterEach, describe, expect, it } from "vitest";
import i18n from "i18next";
import { getLanguageName } from "./const";

describe("getLanguageName", () => {
  afterEach(() => i18n.changeLanguage("en"));

  it("names languages in English for the English UI", () => {
    expect(getLanguageName("bo")).toBe("Tibetan");
    expect(getLanguageName("pi")).toBe("Pāli");
    expect(getLanguageName("xx")).toBeUndefined();
    expect(getLanguageName("")).toBeUndefined();
  });

  it("names languages in the UI language, whatever the browser's Intl data", async () => {
    await i18n.changeLanguage("zh-Hans");
    expect(getLanguageName("bo")).toBe("藏语");
    expect(getLanguageName("bo-classical")).toBe("古典藏文");
    await i18n.changeLanguage("zh-Hant");
    expect(getLanguageName("pi")).toBe("巴利文");
    await i18n.changeLanguage("bo");
    expect(getLanguageName("bo")).toBe("བོད་སྐད");
    expect(getLanguageName("zh")).toBe("རྒྱ་སྐད");
  });
});
