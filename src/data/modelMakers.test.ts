import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { makerInName, modelMaker } from "./modelMakers";

const logo = (name: string, id: string, method: "human" | "ai" | "script" = "ai") => modelMaker(name, id, method)?.logo ?? null;

it("finds the maker in a name only when a logo can stand for it", () => {
  expect(makerInName("Google: Gemini 4 Neon", "google/gemini-4-neon", "ai")).toBe("Google: ");
  expect(makerInName("Claude Sonnet 5.5", "anthropic/claude-sonnet-5.5", "ai")).toBe("");
  expect(makerInName("TheDrummer: Cydonia", "thedrummer/cydonia", "ai")).toBe("");
  // A submitted name is as its team wrote it.
  expect(makerInName("Our team: Whisper", "openai/whisper", "script")).toBe("");
  expect(makerInName("GPT-5: few-shot prompt", "openai/gpt-5", "script")).toBe("");
});

describe("the logo of a model", () => {
  it("comes from the model ID when the site ran the model", () => {
    expect(logo("Claude Sonnet 4.5", "anthropic/claude-sonnet-4.5")).toBe("anthropic.svg");
    expect(logo("My setup", "openai/gpt-5")).toBe("openai.svg");
    expect(logo("Gemini 3 Flash", "google/gemini-3-flash:batch", "human")).toBe("google.svg");
  });

  it("comes from the name when there is no model ID", () => {
    const id = "3b1e294e-fef9-4f5c-b3f9-ef3d95ed7c24";
    expect(logo("GPT-5", id, "human")).toBe("openai.svg");
    expect(logo("GPT-4o mini", id, "script")).toBe("openai.svg");
    expect(logo("Gemini-3-pro-preview", id, "script")).toBe("google.svg");
    expect(logo("Google Vision Stable", id, "script")).toBe("google.svg");
  });

  it("does not use the typed model ID of uploaded answers, which can be another model's", () => {
    expect(logo("OP-Monlam-Whisper-small", "monlam/melong-2.8", "script")).toBe("openpecha.png");
    expect(logo("My own model", "openai/gpt-5", "script")).toBeNull();
  });

  it("shows the team that trained a model, not the maker of its base model", () => {
    expect(logo("Mitra-Qwen", "6e75ce3c-6a9e-4106-a0c3-5fc90bf69e0f", "script")).toBe("mitra.png");
    expect(logo("MITRA Qwen 3.5", "buddhist-nlp/mitra-qwen35-it")).toBe("mitra.png");
    expect(logo("Yigzin-v1", "none", "script")).toBe("bdrc.png");
    expect(logo("Monlam STT V4", "none", "script")).toBe("monlam.png");
    expect(logo("Monlam Whisper", "none", "script")).toBe("monlam.png");
    expect(logo("OP-Monlam-STT-wav2vec", "none", "script")).toBe("openpecha.png");
  });

  it("never guesses the maker", () => {
    expect(logo("Monlamite", "none", "script")).toBeNull();
    expect(logo("Claudette", "none", "script")).toBeNull();
    // Open models that other teams train further.
    for (const name of ["Gemma-SEA-LION-v4-27B-IT", "GPT-J-6B", "GPT-NeoX-20B", "Qwen2.5-7B Tibetan", "Whisper-small Tibetan", "Llama 3 for Pali", "openai/whisper-small Tibetan", "Google Gemma 3 Tibetan"])
      expect(logo(name, "qwen/qwen-2.5-7b", "script"), name).toBeNull();
    expect(logo("Qwen, trained by us", "someone/qwen-tibetan")).toBeNull();
  });

  it("has a file for each maker, and no file without a maker", () => {
    const files = readdirSync("public/model-logos").filter((file) => file !== "LICENSE.txt");
    const ids: Record<string, string> = { mistral: "mistralai", kimi: "moonshotai", zai: "z-ai", grok: "x-ai", nova: "amazon", ibm: "ibm-granite", xiaomimimo: "xiaomi", ai2: "allenai", mitra: "buddhist-nlp", arcee: "arcee-ai", reka: "rekaai" };
    for (const file of files) {
      const maker = file.replace(/\.\w+$/, "");
      expect(logo("x", `${ids[maker] ?? maker}/x`), file).toBe(file);
    }
    expect(existsSync("public/model-logos/LICENSE.txt")).toBe(true);
  });
});
