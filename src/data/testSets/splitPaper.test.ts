import { describe, expect, it } from "vitest";
import { inOrder, splitPaper } from "./splitPaper";

// Made-up text in the form of a typed monastic exam paper.
const PAPER = `༄༅། །བཤད་གྲྭ།

        ཕྱི་ལོ་ ༢༠༢༣ ལོའི་ལོ་རིམ་གཉིས་པའི་ཡིག་རྒྱུགས་ཆེན་མོའི་དྲི་བ་དཔེ་མཚོན་ཙམ་ཞིག

དབུ་མ།

༡༽ དྲི་བ་དང་པོ།
༢༽ དྲི་བ་གཉིས་པ། །
ཚིག་བཅད་ཀྱི་ཕྲེང་བ། །

བརྡ་སྤྲོད།

༣༽ དྲི་བ་གསུམ་པ།

གོང་གསལ་དྲི་བ་གསུམ་ལས་གཉིས་ལ་ལན་བྲིས།`;

describe("splitPaper", () => {
  it("finds the numbered questions with their sections and shows what it left out", () => {
    const { questions, left, numbers } = splitPaper(PAPER);
    expect(questions).toEqual([
      { text: "དྲི་བ་དང་པོ།", section: "དབུ་མ།" },
      // A line directly under a question stays in it: a quoted verse is not cut.
      { text: "དྲི་བ་གཉིས་པ། །\nཚིག་བཅད་ཀྱི་ཕྲེང་བ། །", section: "དབུ་མ།" },
      { text: "དྲི་བ་གསུམ་པ།", section: "བརྡ་སྤྲོད།" },
    ]);
    expect(numbers).toEqual([1, 2, 3]);
    expect(left).toHaveLength(3);
    expect(left[2]).toBe("གོང་གསལ་དྲི་བ་གསུམ་ལས་གཉིས་ལ་ལན་བྲིས།");
  });

  it.each(["༡༽ ཀ", "༼༡༽ ཀ", "༡) ཀ", "༡། ཀ", "1) ཀ", "(1) ཀ", "1. ཀ", "  1.ཀ"])("reads the number in %s", (line) => {
    expect(splitPaper(line)).toEqual({ questions: [{ text: "ཀ", section: "" }], left: [], numbers: [1] });
  });

  it("does not take a year or a decimal for a question number", () => {
    const { questions, left } = splitPaper("༢༠༢༣། ལོའི་རྒྱུགས།\n\n1.5 hours\n\n༡༠༽ ཀ");
    expect(questions.map((question) => question.text)).toEqual(["ཀ"]);
    expect(left).toEqual(["༢༠༢༣། ལོའི་རྒྱུགས།"]);
    expect(questions[0].section).toBe("1.5 hours");
  });

  it("makes each line a question when no line is numbered", () => {
    expect(splitPaper("First?\r\n\r\nSecond?")).toEqual({
      questions: [{ text: "First?", section: "" }, { text: "Second?", section: "" }], left: [], numbers: [],
    });
  });

  it("notices gaps and repeats in the numbers", () => {
    expect(inOrder([1, 2, 3])).toBe(true);
    expect(inOrder([1, 2, 4])).toBe(false);
    expect(inOrder([1, 1, 2])).toBe(false);
  });

  it("finds the question below a number that stands alone on its line", () => {
    const { questions, left } = splitPaper("1)\n\nWhat is one?\n\n2)\n\nWhat is two?");
    expect(questions.map((question) => question.text)).toEqual(["What is one?", "What is two?"]);
    expect(left).toEqual([]);
  });
});
