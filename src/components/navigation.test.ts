import { describe, expect, it } from "vitest";
import { activeEvaluationTab, activeMenuItem, hashRedirect, isPublicPage, redirectFor } from "./navigation";

describe("top menu", () => {
  it.each([
    ["/find", "?task=translation", "find"],
    ["/evaluations", "", "evaluations"],
    ["/evaluations/help", "", "evaluations"],
    ["/leaderboards", "?evaluation=x", "evaluations"],
    ["/evaluate", "", "evaluations"],
    ["/arena", "?arena=x", "evaluations"],
    ["/studio", "", "evaluations"],
    ["/studio", "?action=create", "evaluations"],
    ["/tests", "", "tests"],
    ["/tests/new", "", "tests"],
    ["/tests/paper/one", "", "tests"],
    ["/evaluations/new", "?paper=one", "evaluations"],
    ["/improve", "", "improve"],
  ] as const)("marks %s%s as %s", (path, search, item) => {
    expect(activeMenuItem(path, search)).toBe(item);
  });

  it.each([
    ["/", ""], ["/what-works", "?type=workflows"], ["/about", ""], ["/partners", ""], ["/support", ""], ["/docs", ""], ["/resources", ""], ["/report", ""],
    ["/profile", ""], ["/studio", "?action=users"], ["/studio", "?action=inbox"],
  ])("marks no menu item on %s%s (Home, footer, account and administration pages)", (path, search) => {
    expect(activeMenuItem(path, search)).toBeNull();
  });
});

describe("Test AIs tabs", () => {
  it.each([
    ["/evaluations", "?evaluation=x", "browse"],
    ["/leaderboards", "?evaluation=x&method=ai", "browse"],
    ["/evaluate", "?method=human", "grade"],
    ["/evaluate", "?method=script", "submit"],
    ["/studio", "", "create"],
    ["/evaluations/help", "", "help"],
  ] as const)("marks %s%s as %s", (path, search, tab) => {
    expect(activeEvaluationTab(path, search)).toBe(tab);
  });

  it("marks no tab on Test AIs itself: it is the page above the tabs", () => {
    expect(activeEvaluationTab("/evaluations")).toBeNull();
    expect(activeEvaluationTab("/leaderboards", "?task=translation")).toBeNull();
  });

  it("has no tab row on administration pages and outside Test AIs", () => {
    expect(activeEvaluationTab("/studio", "?action=funding")).toBeNull();
    expect(activeEvaluationTab("/find")).toBeNull();
    expect(activeEvaluationTab("/arena")).toBeNull();
  });
});

describe("old addresses", () => {
  it.each([
    // Best AI for your work used to be the home page.
    ["/", "?task=translation&input_language=bo", "/find?task=translation&input_language=bo"],
    ["/", "?q=ocr", "/find?q=ocr"],
    // The old grading page lived at /benchmarks with its filters.
    ["/benchmarks", "?method=human", "/evaluate?method=human"],
    ["/benchmarks", "?task=translation", "/evaluate?task=translation"],
    // Test sets moved to Exam papers for AI (once Tests, before that Benchmarks), workflows and guides to What works.
    ["/resources/test-sets", "?kind=exam-papers", "/tests?kind=exam-papers"],
    ["/benchmarks", "", "/tests"],
    ["/benchmarks", "?kind=exam-papers&q=geshe&lineage=gelug", "/tests?kind=exam-papers&q=geshe&lineage=gelug"],
    // A link shared on Facebook or with tracking keys opens Exam papers for AI, not grading.
    ["/benchmarks", "?fbclid=abc&utm_source=newsletter", "/tests?fbclid=abc&utm_source=newsletter"],
    ["/resources", "?type=workflows&resource=abc", "/what-works?type=workflows&resource=abc"],
    ["/resources", "?type=guides&q=GEPA", "/what-works?type=guides&q=GEPA"],
    ["/directory", "", "/resources"],
    // Gaps became part of Improve AI.
    ["/gaps", "", "/improve"],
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

describe("old links to create a test", () => {
  it.each([
    ["?action=create", "/evaluations/new"],
    ["?action=create&method=ai&access=team", "/evaluations/new"],
    ["?action=create&paper=one", "/evaluations/new?paper=one"],
    ["?action=create&task=translation&input_language=bo&output_language=en", "/tests/new?kind=translations&input_language=bo&output_language=en"],
    ["?action=create&task=summarization&output_language=same", "/tests/new?kind=other&task=summarization"],
  ])("sends /studio%s to %s", (search, to) => {
    expect(redirectFor("/studio", search)).toBe(to);
  });

  it("keeps the form that tests a skill, and every other page of a test", () => {
    for (const search of ["?action=create&source=skill", "?evaluation=x&action=manage", ""]) expect(redirectFor("/studio", search)).toBeNull();
  });

  it("opens a shared paper without waiting for sign-in", () => {
    expect(isPublicPage("/tests/paper/one")).toBe(true);
    expect(isPublicPage("/studio")).toBe(false);
  });
});
