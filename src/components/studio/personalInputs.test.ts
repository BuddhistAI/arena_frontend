import { describe, expect, it } from "vitest";
import { assignment, parseAnswers, sources } from "./personalInputs";

describe("manual translations", () => {
  it("keeps Tibetan text and multiline replies for single inputs", () => {
    const input = sources(" ཆོས་\r\n ");
    expect(assignment("Translate", input)).toBe("Translate\n\nཆོས་");
    expect(parseAnswers("Dharma\nTeaching", 1, "My Claude")).toEqual([
      "Dharma\nTeaching",
    ]);
  });
  it("restores source order and preserves paragraphs from a fenced JSON reply", () => {
    const reply = [
      { id: 2, response: "Two" },
      { id: 1, response: "One\ncontinued" },
    ];
    expect(
      parseAnswers(
        "```json\n" + JSON.stringify(reply) + "\n```",
        2,
        "My Claude",
      ),
    ).toEqual(["One\ncontinued", "Two"]);
    expect(assignment("Translate", ["a", "b"])).toContain('"id": 2');
    expect(parseAnswers("one\r\ntwo", 2, "Baseline")).toEqual(["one", "two"]);
  });
  it.each([
    "one",
    "one\n\ntwo",
    "[]",
    "[invalid",
    '[{"id":2,"response":"a"},{"id":2,"response":"b"}]',
    '[{"id":1,"response":"a"},{"id":3,"response":"b"}]',
  ])("rejects misaligned input %s", (text) => {
    expect(() => parseAnswers(text, 2, "My Claude")).toThrow(
      "My Claude needs 2 answers",
    );
  });
});
