import { describe, expect, it } from "vitest";
import { activeEvaluationTab, activeMenuItem, hashRedirect, redirectFor } from "./navigation";

describe("top menu", () => {
  it.each([
    ["/", "", "home"],
    ["/find", "?task=translation", "find"],
    ["/evaluations", "", "evaluations"],
    ["/evaluations/help", "", "evaluations"],
    ["/leaderboards", "?evaluation=x", "evaluations"],
    ["/evaluate", "", "evaluations"],
    ["/arena", "?arena=x", "evaluations"],
    ["/studio", "", "evaluations"],
    ["/studio", "?action=create", "evaluations"],
    ["/tests", "", "tests"],
    ["/what-works", "?type=workflows", "whatWorks"],
  ] as const)("marks %s%s as %s", (path, search, item) => {
    expect(activeMenuItem(path, search)).toBe(item);
  });

  it.each([
    ["/about", ""], ["/partners", ""], ["/support", ""], ["/docs", ""], ["/resources", ""], ["/report", ""],
    ["/profile", ""], ["/studio", "?action=users"], ["/studio", "?action=inbox"],
  ])("marks no menu item on %s%s (footer, account and administration pages)", (path, search) => {
    expect(activeMenuItem(path, search)).toBeNull();
  });
});

describe("Rank AI tabs", () => {
  it.each([
    ["/evaluations", "", "browse"],
    ["/leaderboards", "", "browse"],
    ["/evaluate", "?method=human", "grade"],
    ["/studio", "", "create"],
    ["/evaluations/help", "", "help"],
  ] as const)("marks %s%s as %s", (path, search, tab) => {
    expect(activeEvaluationTab(path, search)).toBe(tab);
  });

  it("has no tab row on administration pages and outside Rank AI", () => {
    expect(activeEvaluationTab("/studio", "?action=funding")).toBeNull();
    expect(activeEvaluationTab("/find")).toBeNull();
    expect(activeEvaluationTab("/arena")).toBeNull();
  });
});

describe("old addresses", () => {
  it.each([
    // Find AI used to be the home page.
    ["/", "?task=translation&input_language=bo", "/find?task=translation&input_language=bo"],
    ["/", "?q=ocr", "/find?q=ocr"],
    // The old grading page lived at /benchmarks with its filters.
    ["/benchmarks", "?method=human", "/evaluate?method=human"],
    ["/benchmarks", "?task=translation", "/evaluate?task=translation"],
    // Test sets moved to AI test papers (once Tests, before that Benchmarks), workflows and guides to What works.
    ["/resources/test-sets", "?kind=exam-papers", "/tests?kind=exam-papers"],
    ["/benchmarks", "", "/tests"],
    ["/benchmarks", "?kind=exam-papers&q=geshe&lineage=gelug", "/tests?kind=exam-papers&q=geshe&lineage=gelug"],
    // A link shared on Facebook or with tracking keys opens AI test papers, not grading.
    ["/benchmarks", "?fbclid=abc&utm_source=newsletter", "/tests?fbclid=abc&utm_source=newsletter"],
    ["/resources", "?type=workflows&resource=abc", "/what-works?type=workflows&resource=abc"],
    ["/resources", "?type=guides&q=GEPA", "/what-works?type=guides&q=GEPA"],
    ["/directory", "", "/resources"],
  ])("sends %s%s to %s", (path, search, destination) => {
    expect(redirectFor(path, search)).toBe(destination);
  });

  it.each([
    ["/", ""],
    ["/", "?utm_source=x"],
    ["/tests", ""],
    ["/tests", "?kind=exam-papers&q=geshe&lineage=gelug"],
    ["/resources", "?type=projects"],
    ["/leaderboards", "?evaluation=x"],
    ["/evaluations", ""],
  ])("keeps %s%s where it is", (path, search) => {
    expect(redirectFor(path, search)).toBeNull();
  });

  it("opens the design preview's hash links on their pages, and ignores other hashes", () => {
    expect(hashRedirect("#/benchmarks?method=ai")).toBe("/evaluate?method=ai");
    expect(hashRedirect("#/directory")).toBe("/resources");
    expect(hashRedirect("#/find")).toBe("/find");
    expect(hashRedirect("#support")).toBeNull();
    expect(hashRedirect("#/unknown")).toBeNull();
  });
});
