import "../../i18n";
import { expect, it } from "vitest";
import { errorUnit, votesOf } from "./plainScore";

it("reads from the scorer's label what an error rate counts", () => {
  expect(["Character Error Rate (CER)", "WER", "Syllable Error Rate", "chrF"].map(errorUnit)).toEqual(["characters", "words", "syllables", null]);
});

it("says in how many comparisons an AI was, and flags fewer than ten as early", () => {
  expect(votesOf("human", 41)).toEqual({ text: "compared 41 times", early: false });
  expect(votesOf("ai", 1)).toEqual({ text: "compared 1 time", early: true });
  // Scored examples are not votes.
  expect(votesOf("script", 3)).toEqual({ text: "", early: false });
});

it("does not make up a vote count the server did not report", () => {
  expect(votesOf("human", null)).toEqual({ text: "Number of grades not reported", early: false });
});
