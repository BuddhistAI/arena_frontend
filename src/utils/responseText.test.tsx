import { render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import MarkdownText from "../components/MarkdownText";
import { anchorResponseText, fromApiOffset, plainQuote, selectedRange, toApiOffset, type Highlight } from "./responseText";

const show = (source: string, highlights: Highlight[] = []) =>
  render(<MarkdownText text={source} rehypePlugins={[[anchorResponseText, { source, highlights }]]} />).container;

afterEach(() => window.getSelection()?.removeAllRanges());

// Selects `words` of what is rendered, as a drag over them would, and
// answers with the part of the source that gives.
const select = (container: HTMLElement, source: string, from: string, to = from) => {
  const texts: Text[] = [];
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  const first = texts.find((text) => text.data.includes(from))!;
  const last = texts.find((text) => text.data.includes(to))!;
  window.getSelection()!.setBaseAndExtent(first, first.data.indexOf(from), last, last.data.indexOf(to) + to.length);
  const range = selectedRange(container, source);
  return range && source.slice(range.start, range.end);
};

it.each([
  ["plain words", "One two three.", "two", "two"],
  ["bold words", "One **two** three.", "two", "two"],
  ["words after escapes and entities", "1 \\* 2 &lt;b&gt; &amp; then *this* one", "one", "one"],
  ["words in a quote's second line", "> first line\n> second line", "second", "second"],
  ["inline code", "Run `the code` now", "code", "code"],
  ["a code block", "```python\nprint(1)\n```", "print", "print"],
  ["a list item", "- one\n- two\n", "two", "two"],
  ["Tibetan with marks that are not rendered", "དེ་ལ་**རྒྱུ་མེད་**ལས་སྐྱེ་བ།", "སྐྱེ་བ", "སྐྱེ་བ"],
])("finds %s in the source", (_, source, words, expected) => {
  expect(select(show(source), source, words)).toBe(expected);
});

it("spans paragraphs and leaves out the spaces around", () => {
  const source = "# Title\n\nFirst **bold** end.\n\nSecond one.";
  expect(select(show(source), source, " end.", "Second ")).toBe("end.\n\nSecond");
});

it("takes a whole Tibetan stack where only a part of it is selected", () => {
  const source = "རྒྱུ་མེད།";
  expect(select(show(source), source, "ྒ")).toBe("རྒྱུ");
});

it("takes a single character", () => {
  const source = "བདེན་པ།";
  expect(select(show(source), source, "ད")).toBe("དེ");
});

it("ignores spaces alone and a selection that starts elsewhere", () => {
  const source = "One two";
  const container = show(source);
  expect(select(container, source, " ")).toBeNull();
  const other = show("Other words");
  select(other, "Other words", "Other");
  expect(selectedRange(container, source)).toBeNull();
});

it("highlights every piece of a note's words and changes no text", () => {
  const source = "One **two** three.";
  const start = source.indexOf("e **");
  const container = show(source, [{ id: "n1", start, end: source.indexOf("ree") }]);
  const marks = [...container.querySelectorAll("mark")];
  expect(marks.map((mark) => mark.textContent)).toEqual(["e ", "two", " th"]);
  expect(marks.filter((mark) => mark.getAttribute("role") === "button")).toHaveLength(1);
  expect(container.textContent).toBe("One two three.");
});

it("counts Unicode characters for the API", () => {
  const source = "🙏 རྒྱུ";
  expect(toApiOffset(source, 3)).toBe(2);
  expect(fromApiOffset(source, 2)).toBe(3);
});

it("shows a quote without its markdown marks", () => {
  expect(plainQuote("## **Two** `words`")).toBe("Two words");
});
