import { expect, it } from "vitest";
import { passageFile, readPassages, splitPassages } from "./passages";

it("keeps a passage's own lines and divides only at ---", () => {
  expect(splitPassages("\uFEFF\r\n ཀ།\r\nཁ།\r\n\r\nག།\r\n")).toEqual([" ཀ།\nཁ།\n\nག།"]);
  expect(splitPassages("ཀ།\n---\n\nཁ།\n ---- \n\n---\n")).toEqual(["ཀ།", "ཁ།"]);
  expect(splitPassages("---\ntitle: Praise\ntags:\n  - verse\n---\nཀ།")).toEqual(["ཀ།"]);
  expect(splitPassages("---\nཀ།\n---\nཁ།")).toEqual(["ཀ།", "ཁ།"]);
  expect(splitPassages(" \n---\n")).toEqual([]);
});

it("says which passage is too long or repeated", () => {
  const passage = (text: string) => ({ text, source: "a.txt" });
  expect(passageFile([passage("ཀ"), passage("ཀ".repeat(2001))]).error).toMatch(/^Passage 2 \(a.txt\) has 2,001 characters/);
  expect(passageFile([passage("ཀ".repeat(2000))]).error).toBeUndefined();
  expect(passageFile([passage("ཀ"), passage("ཀ")]).error).toMatch(/same as passage 1/);
});

it("refuses files it cannot read as passages", async () => {
  expect((await readPassages([new File([new Uint8Array([0xff, 0xfe, 0x40])], "word.txt")])).error).toMatch(/UTF-8/);
  expect((await readPassages([new File(["x"], "text.docx")])).error).toMatch(/not a TXT or Markdown/);
  expect((await readPassages([new File(["{}"], "a.jsonl"), new File(["x"], "b.txt")])).error).toMatch(/on its own/);
  const jsonl = new File(["{}"], "a.jsonl");
  expect(await readPassages([jsonl])).toEqual({ file: jsonl });
});
