import { beforeEach, describe, expect, it } from "vitest";
import i18n from "../../i18n";
import { taskChoices, taskLabel } from "./platformUtils";
import { foldName, matchTerms, rememberTerms, tagLabel, termName } from "./termNames";
import { UI_LANGUAGE_CODES } from "../../i18n/languages";

// The app's own tasks, as the server lists them (service/platform_catalogue.py).
const BUILT_IN = ["translation", "question_answer", "ocr", "transcription", "text_correction",
  "summarization", "search", "segmentation", "other"];

beforeEach(async () => {
  await i18n.changeLanguage("en");
});

it.each(UI_LANGUAGE_CODES)("names every built-in task in %s", async (code) => {
  await i18n.changeLanguage(code);
  for (const task of BUILT_IN) {
    const name = taskLabel(task);
    expect(name, task).not.toMatch(/platform\.tasks\./);
    expect(name, task).not.toBe(task);
  }
});

it("names tasks in the UI language", async () => {
  await i18n.changeLanguage("bo");
  expect(taskLabel("question_answer")).toBe("ནང་ཆོས་ཀྱི་ཤེས་བྱ།");
  await i18n.changeLanguage("zh-Hant");
  expect(taskLabel("segmentation")).toBe("文字分段");
});

it("keeps the given name of a task the app does not know", () => {
  expect(taskLabel("align_pali", "Align Pāli passages")).toBe("Align Pāli passages");
  expect(taskLabel("align_pali")).toBe("Align pali");
});

it("offers every task to choose from, but only tasks in use to filter by", () => {
  const tasks = [
    { id: "ocr", label: "OCR & text recognition", built_in: true, in_use: false },
    { id: "question_answer", label: "Buddhist Knowledge", built_in: true, in_use: true },
    { id: "align_pali", label: "align pali", built_in: false, in_use: true },
  ];
  expect(taskChoices(tasks).map((task) => task.label)).toEqual(["Buddhist Knowledge", "align pali", "Image transcription (OCR)"]);
  expect(taskChoices(tasks, { inUseOnly: true }).map((task) => task.id)).toEqual(["question_answer", "align_pali"]);
  expect(taskChoices([
    { id: "ocr", label: "OCR", in_use: true },
    { id: "translation", label: "Translation", in_use: false },
    { id: "question_answer", label: "Q&A", in_use: false },
  ], { inUseOnly: true }).map(task => task.label)).toEqual(["Buddhist Knowledge", "Buddhist Translation", "Image transcription (OCR)"]);
  // An older server says nothing about use: keep everything.
  expect(taskChoices([{ id: "ocr", label: "OCR" }], { inUseOnly: true })).toHaveLength(1);
});

describe("names of tasks and tags the app has no translation of", () => {
  const names = { en: "Align Pāli passages", bo: "པཱ་ལིའི་ཚིག་ཚན་སྒྲིག་པ།", "zh-Hant": "對齊巴利文段落" };

  it("shows the name in the UI language, else the other Chinese script, else English", async () => {
    await i18n.changeLanguage("bo");
    expect(taskLabel("align_pali", names)).toBe("པཱ་ལིའི་ཚིག་ཚན་སྒྲིག་པ།");
    await i18n.changeLanguage("zh-Hans");
    expect(taskLabel("align_pali", names)).toBe("對齊巴利文段落");
    expect(termName({ en: "Pāli canon" }, "x")).toBe("Pāli canon");
    expect(termName({ bo: "དབུ་མ།" }, "x", "en")).toBe("དབུ་མ།");
    expect(termName({}, "Pāli canon")).toBe("Pāli canon");
  });

  it("names a tag from the options when the page has no names for it", async () => {
    await i18n.changeLanguage("zh-Hant");
    rememberTerms({ tasks: [], languages: [], methods: [], tags: ["Madhyamaka"],
      tag_terms: { Madhyamaka: { names: { en: "Madhyamaka", "zh-Hant": "中觀" }, can_edit: false } } });
    expect(tagLabel("Madhyamaka")).toBe("中觀");
    expect(tagLabel("Never named")).toBe("Never named");
  });

  it("matches a typed name in any language, ignoring case, accents and Tibetan punctuation", () => {
    const candidates = [
      { key: "question_answer", label: "Buddhist Knowledge", names: ["question_answer", "Buddhist Knowledge", "དྲི་ལན།"] },
      { key: "translation", label: "Buddhist Translation", names: ["translation", "Translation", "ཡིག་སྒྱུར།"] },
    ];
    expect(matchTerms({ bo: "དྲི་ལན" }, candidates).exact?.key).toBe("question_answer");
    expect(matchTerms({ en: "TRANSLATION " }, candidates).exact?.key).toBe("translation");
    expect(foldName("Pāli")).toBe(foldName("pali"));
    const { exact, similar } = matchTerms({ en: "Knowledge" }, candidates);
    expect(exact).toBeUndefined();
    expect(similar.map((item) => item.key)).toEqual(["question_answer"]);
    expect(matchTerms({ en: "Qu" }, candidates).similar).toEqual([]);
  });
});
