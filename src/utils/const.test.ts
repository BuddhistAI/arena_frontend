import { afterEach, describe, expect, it } from "vitest";
import i18n from "../i18n";
import { getLanguageName } from "./const";

describe("getLanguageName", () => {
  afterEach(() => i18n.changeLanguage("en"));

  it("names languages in English for the English UI", () => {
    expect(getLanguageName("bo")).toBe("Tibetan");
    expect(getLanguageName("pi")).toBe("Pāli");
    expect(getLanguageName("xx")).toBeUndefined();
  });

  it("names languages in the UI language", async () => {
    await i18n.changeLanguage("zh-Hans");
    expect(getLanguageName("bo")).toBe("藏语");
    expect(getLanguageName("bo-classical")).toBe("古典藏文");
    await i18n.changeLanguage("bo");
    expect(getLanguageName("bo")).toBe("བོད་སྐད་");
    expect(getLanguageName("sa")).toBe("ལེགས་སྦྱར་སྐད།");
  });

  it("falls back to English where the UI language has no name", async () => {
    await i18n.changeLanguage("bo");
    expect(getLanguageName("es")).toBe("Spanish");
  });
});
