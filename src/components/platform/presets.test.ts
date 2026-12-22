import { describe, expect, it } from "vitest";
import { PRESETS, isPresetTask, presetLink, presetOf } from "./presets";

describe("Presets of Best AI for your work", () => {
  it("offers Knowledge, Translation and Transcription, in that order", () => {
    expect(PRESETS.map((preset) => preset.id)).toEqual(["knowledge", "translation", "transcription"]);
  });

  it("covers scanned pages and recordings with Transcription", () => {
    expect(presetLink(PRESETS[2])).toBe("/find?task=ocr&task=transcription");
    expect(presetOf(["ocr"])?.id).toBe("transcription");
    expect(presetOf(["transcription"])?.id).toBe("transcription");
    expect(presetOf(["ocr", "transcription"])?.id).toBe("transcription");
  });

  it("knows the old name of Buddhist Knowledge, and no preset for other tasks", () => {
    expect(presetOf(["qa"])?.id).toBe("knowledge");
    expect(presetOf(["toc_extraction"])).toBeUndefined();
    expect(presetOf(["translation", "ocr"])).toBeUndefined();
    expect(presetOf([])).toBeUndefined();
    expect(isPresetTask("qa")).toBe(true);
    expect(isPresetTask("summarization")).toBe(false);
  });
});
