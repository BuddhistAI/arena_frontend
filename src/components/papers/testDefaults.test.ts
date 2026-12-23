import { afterEach, expect, it, vi } from "vitest";
import { defaultPrompt } from "./testDefaults";

afterEach(() => vi.restoreAllMocks());

it("names Tibetan in the instructions, also in a browser that does not know its name", () => {
  // Chrome gives back "bo" for Tibetan.
  vi.spyOn(Intl.DisplayNames.prototype, "of").mockImplementation((code) => (code === "en" ? "English" : code));
  expect(defaultPrompt({ task: "translation", input_language: "bo", output_language: "en" }))
    .toBe("Translate the text from Tibetan to English. Give only the translation.");
});
