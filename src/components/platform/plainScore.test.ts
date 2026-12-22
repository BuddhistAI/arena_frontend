import "../../i18n";
import { describe, expect, it } from "vitest";
import { plainScore } from "./plainScore";

describe("plainScore", () => {
  it("turns character and word error rates into mistakes per 100", () => {
    expect(plainScore({ method: "script", metric: "Character Error Rate (CER)", score: 0.229, votes: null }))
      .toEqual({ text: "About 23 mistakes per 100 characters", early: false });
    expect(plainScore({ method: "script", metric: "WER", score: 0.042, votes: 3 }).text)
      .toBe("About 4.2 mistakes per 100 words");
  });

  it("names the scorer when it is not an error rate", () => {
    expect(plainScore({ method: "script", metric: "chrF", score: 61.25, votes: null }).text).toBe("chrF 61.25");
  });

  it("gives the reported vote count and flags fewer than ten votes as early", () => {
    expect(plainScore({ method: "human", metric: "Elo rating", score: 1100, votes: 41 }))
      .toEqual({ text: "Voted best by people · 41 votes", early: false });
    expect(plainScore({ method: "ai", metric: "Elo rating", score: 1100, votes: 1 }))
      .toEqual({ text: "Graded best by AI · 1 vote", early: true });
  });

  it("does not make up a vote count the server did not report", () => {
    expect(plainScore({ method: "human", metric: "Elo rating", score: 1100, votes: null }))
      .toEqual({ text: "Vote count not reported", early: false });
  });
});
