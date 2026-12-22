import "../../i18n";
import { expect, it } from "vitest";
import { errorUnit, votesOf } from "./plainScore";

it("reads from the scorer's label what an error rate counts", () => {
  expect(["Character Error Rate (CER)", "WER", "Syllable Error Rate", "chrF"].map(errorUnit)).toEqual(["characters", "words", "syllables", null]);
});

it("flags an AI with fewer than ten comparisons, and makes up no count", () => {
  expect(votesOf("human", 41).early).toBe(false);
  expect(votesOf("ai", 1).early).toBe(true);
  expect(votesOf("human", null).early).toBe(false);
  // Scored examples are not votes.
  expect(votesOf("script", 3).early).toBe(false);
});
