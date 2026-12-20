import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  blindAiEvaluationFixture,
  completedFirstEvaluationsFixture,
  ongoingHumanEvaluationFixture,
  evaluationFixture,
  leaderboardFixture,
  optionsFixture,
  overviewEvaluationsFixture,
  overviewLeaderboardsFixture,
  referenceAiEvaluationFixture,
} from "../src/test/platformFixtures";
import { compareEvaluationResults } from "../src/components/platform/platformUtils";

// Browser contract tests use explicitly synthetic responses, never live tokens,
// real rankings, or paid inference. Backend workflows have separate API/DB tests.
test.beforeEach(async ({ page }) => {
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:4173") return route.abort();
    if (!url.pathname.startsWith("/api/")) return route.continue();
    const path = url.pathname.slice(4);
    let data: unknown;
    if (path === "/platform/options") data = optionsFixture;
    else if (path === "/platform/discovery" || path === "/platform/evaluations") data = { items: [evaluationFixture], total: 1 };
    else if (path === `/platform/evaluations/${evaluationFixture.id}`) data = evaluationFixture;
    else if (path.endsWith("/leaderboard")) data = { ...leaderboardFixture, method: url.searchParams.get("method") || "human" };
    else if (path === "/platform/resources") data = { items: [
      { id: "gepa", name: "GEPA guide", category: "guides", description: "A synthetic browser-test resource.", url: "https://example.org/gepa", languages: ["English"], tags: ["optimization"] },
      { id: "workflow", name: "Synthetic translation workflow", category: "workflows", description: "A synthetic workflow for browser tests, with no real model recommendation.", languages: ["bo", "en"], tags: ["translation"], workflow: { task: "translation", input_language: "bo", output_language: "en", model_ids: ["test/alpha"], skill_urls: [], steps: ["Prepare a glossary.", "Review the output with a specialist."], prompt: "Translate {passage} using the supplied glossary." }, evidence: null },
    ] };
    else if (path === "/platform/support") data = { partners: [], budget: { remaining_usd: null, spent_usd: null, reset_at: null, updated_at: null, source: null, status: "unknown" }, funding_url: null };
    else return route.fulfill({ status: 404, json: { detail: `Unexpected browser-test API route: ${path}` } });
    return route.fulfill({ json: data });
  });
});

async function openFilters(page: Page) {
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  // Find AI keeps its extra filters behind "More filters"; the other pages
  // fold theirs on phones.
  const button = page.getByRole("button", { name: /^(Search & filters|Filters|More filters)/ });
  if (await button.isVisible() && await button.getAttribute("aria-expanded") === "false") {
    await button.click();
  }
}

async function navigate(page: Page, name: string) {
  const mobile = page.getByRole("button", { name: "Open sidebar" });
  if (await mobile.isVisible()) await mobile.click();
  await page.getByRole("navigation", { name: "Main navigation", exact: true }).getByRole("link", { name, exact: true }).click();
}

test("phone discovery keeps the first model in view and filters easy to reopen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/find");
  await expect(page.getByRole("button", { name: "Buddhist Knowledge", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Buddhist Translation", exact: true })).toBeVisible();
  const first = page.getByText("Test model Alpha", { exact: true });
  await expect(first).toBeInViewport();
  const sidebar = page.getByRole("button", { name: "Open sidebar" });
  await sidebar.focus();
  await sidebar.press("Enter");
  await expect(page.getByRole("navigation", { name: "Main navigation", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sidebar).toBeFocused();
  await openFilters(page);
  await page.getByLabel("Input language", { exact: true }).selectOption("en");
  const filters = page.getByRole("button", { name: /^More filters\s*1 filter on$/ });
  await filters.click();
  await expect(filters).toHaveAttribute("aria-expanded", "false");
  await expect(first).toBeInViewport();
  await filters.click();
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("en");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("a phone reader can browse public examples and return to rankings", async ({ page }) => {
  await page.setViewportSize({width: 320, height: 740});
  await page.route("**/platform/evaluations/*/evidence?*", route => route.fulfill({
    json: {
      items: ["First passage", "Second passage", "Third passage"].map((input, id) => ({ id: String(id), input })),
      total: 3, case_count: 1665, topics: [], full_access: false, sample_count: 3,
    },
  }));
  await page.goto("/leaderboards");
  // The page leads with the chosen evaluation; read examples in that card.
  const card = page.getByRole("region", { name: /^Translation test evaluation/ });
  await card.getByRole("button", {name: /^Examples/}).click();
  await expect(card.getByText("First passage")).toBeVisible();
  await expect(card.getByText("Second passage")).toHaveCount(0);
  await card.getByRole("button", {name: "Next example"}).click();
  await expect(card.getByText("Second passage")).toBeVisible();
  await expect(card.getByText("First passage")).toHaveCount(0);
  expect(await page.locator("main").evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await card.getByRole("button", {name: "Leaderboard", exact:true}).click();
  await expect(card.getByText("Test model Alpha", {exact:true}).first()).toBeVisible();
});

test("public discovery remains usable without authentication", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/find");
  await expect(page.getByRole("heading", { name: "Find the best AI for your task" })).toBeVisible();
  await expect(page.getByText("Test model Alpha", { exact: true })).toBeVisible();
  await expect(page.getByText("Voted best by people · 40 votes", { exact: true })).toBeVisible();
  await navigate(page, "Evaluate AIs");
  await expect(page.getByRole("heading", { name: "Evaluate AIs", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^More filters/ }).click();
  await expect(page.getByRole("combobox", { name: "Filter by evaluation method" }).getByRole("option")).toHaveText(["Human grading", "AI grading", "Rule-based grading"]);
  expect(errors).toEqual([]);
});

test("Find the best AI filters ranked results by task and preserves the selection", async ({ page }) => {
  await page.goto("/find?input_language=en");
  const task = page.getByRole("combobox", { name: "Task", exact: true });
  await expect(task).toHaveValue("");
  const filtered = page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname.endsWith("/platform/discovery") &&
      url.searchParams.get("task") === "translation" &&
      url.searchParams.get("input_language") === "en";
  });
  await task.selectOption("translation");
  await filtered;
  await page.reload();
  await expect(task).toHaveValue("translation");
  await expect(page.getByRole("link", { name: "Create an evaluation" })).toHaveAttribute("href", /task=translation/);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(task).toHaveValue("");
  await expect(page).toHaveURL(/\/find$/);
});

test("same-language filters and selectable tag pills survive refresh", async ({ page }) => {
  await page.goto("/find");
  await openFilters(page);
  await page.getByLabel("Input language", { exact: true }).selectOption("en");
  await page.getByLabel("Output language", { exact: true }).selectOption("same");
  await page.getByLabel("Context", { exact: true }).click();
  await page.getByRole("button", { name: "Madhyamaka", exact: true }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Search context tags" }).press("Escape");
  await expect(page).toHaveURL(/tag=Madhyamaka/);
  await page.reload();
  await openFilters(page);
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("en");
  await expect(page.getByLabel("Output language", { exact: true })).toHaveValue("same");
  await expect(page.getByRole("button", { name: "Remove Madhyamaka" })).toBeVisible();
});

test("leaderboards render scoped results and retain horizontal scrolling on phones", async ({ page }) => {
  await page.goto(`/leaderboards?evaluation=${evaluationFixture.id}&method=human`);
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("table").getByText("Test model Gamma")).toBeVisible();
  await expect(page.getByRole("table").getByText("Not measured")).toBeVisible();
  await page.getByRole("button", { name: "Average cost", exact: true }).click();
  const rows = page.getByRole("table").getByRole("row");
  await expect(rows.nth(1)).toContainText("Test model Beta");
  await expect(rows.last()).toContainText("Test model Gamma");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("All leaderboards exposes both completed AI evaluations and returns from a specific result", async ({ page }) => {
  const errors: string[] = [];
  const requestedMethods: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/api/platform/**", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:4173") return route.fallback();
    const path = url.pathname.slice(4);
    const method = url.searchParams.get("method");
    if (method) requestedMethods.push(method);
    if (method && !["human", "ai", "script"].includes(method)) {
      return route.fulfill({ status: 422, json: { detail: "Only concrete evaluation methods may reach the API" } });
    }
    if (path === "/platform/evaluations") {
      const rankedOnly = url.searchParams.get("ranked_only") === "true";
      const items = overviewEvaluationsFixture.map(item => item.id === blindAiEvaluationFixture.id
        ? { ...item, input_language: null, output_language: null }
        : item).filter(item =>
        (!method || item.methods.some(value => value === method)) &&
        (!rankedOnly || Boolean(item.top_performing && (!method || item.top_performing.method === method))) &&
        (url.searchParams.get("unranked_only") !== "true" || !item.top_performing || Boolean(method && item.top_performing.method !== method)),
      );
      const offset = Number(url.searchParams.get("offset") || 0);
      const limit = Number(url.searchParams.get("limit") || 50);
      return route.fulfill({ json: { items: items.slice(offset, offset + limit), total: items.length } });
    }
    const evidence = overviewEvaluationsFixture.find(item => path === `/platform/evaluations/${item.id}/evidence`);
    if (evidence) return route.fulfill({json: {items:[{id:"sample",input:"A public sample question",topic:"logic"}],total:1,case_count:50,topics:["logic"],full_access:false,sample_count:1,references_available:true}});
    const evaluation = overviewEvaluationsFixture.find(item => path === `/platform/evaluations/${item.id}`);
    if (evaluation) return route.fulfill({ json: evaluation });
    const board = Object.values(overviewLeaderboardsFixture).find(item => path === `/platform/evaluations/${item.evaluation_id}/leaderboard` && item.method === method);
    if (board) return route.fulfill({ json: board });
    return route.fallback();
  });

  await page.goto("/leaderboards");
  const all = page.getByRole("button", { name: "All", exact: true });
  const selector = page.getByRole("combobox", { name: "Evaluation", exact: true });
  const back = page.getByRole("button", { name: "All evaluations", exact: true });
  const blind = page.getByRole("region", { name: `${blindAiEvaluationFixture.name}, AI grading leaderboard` });
  const reference = page.getByRole("region", { name: `${referenceAiEvaluationFixture.name}, AI grading leaderboard` });
  await expect(all).toHaveAttribute("aria-pressed", "true");
  await expect(selector).toHaveCount(0);
  await openFilters(page);
  await expect(page.getByRole("combobox", { name: "Task", exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Input language", exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Output language", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Context", exact: true })).toBeVisible();
  const header = blind.locator("header").first();
  const title = header.getByRole("heading", { name: blindAiEvaluationFixture.name });
  const methodLabel = header.getByText("AI grading", { exact: true });
  await expect(title).toBeVisible();
  await expect(header.getByText("Languages not specified", { exact: false })).toHaveCount(0);
  expect((await title.boundingBox())!.y).toBeLessThan((await methodLabel.boundingBox())!.y);
  expect(await title.evaluate(el => parseFloat(getComputedStyle(el).fontSize)))
    .toBeGreaterThan(await methodLabel.evaluate(el => parseFloat(getComputedStyle(el).fontSize)));
  await expect(blind.getByText("Test model Alpha", { exact: true })).toBeVisible();
  await expect(reference.getByText("Test model Beta", { exact: true })).toBeVisible();
  await expect(page.getByText("Awaiting results", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/leaderboards$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

  const compactWidth = (await blind.boundingBox())!.width;
  const desktopGrid = await page.evaluate(() => window.innerWidth >= 768);
  await blind.getByRole("button", {name:/^Questions/}).click();
  await expect(blind.getByText("A public sample question")).toBeVisible();
  await expect(blind).toHaveAttribute("data-expanded","true");
  await expect(reference).toBeVisible();
  if (desktopGrid) expect((await blind.boundingBox())!.width).toBeGreaterThan(compactWidth * 1.8);
  await expect(blind.getByRole("button",{name:"Sign in to view all 50 questions"})).toBeVisible();
  await expect(back).toHaveCount(0);
  await page.reload();
  await expect(blind.getByText("A public sample question")).toBeVisible();
  await expect(reference).toBeVisible();
  await blind.getByRole("button",{name:"Methodology",exact:true}).click();
  await expect(blind.getByRole("heading",{name:"Methodology",exact:true})).toBeVisible();
  await expect(blind).toHaveAttribute("data-expanded","true");
  await expect(reference).toBeVisible();
  await blind.getByRole("button",{name:"Leaderboard",exact:true}).click();
  await expect(blind.getByRole("row")).toHaveCount(4);
  await expect(blind).toHaveAttribute("data-expanded","false");
  await blind.getByRole("button",{name:"Expand card"}).click();
  await expect(blind).toHaveAttribute("data-expanded","true");
  await expect(blind.getByRole("row")).toHaveCount(16);
  await expect(reference).toBeVisible();
  await blind.getByRole("button",{name:"Collapse card"}).click();
  await expect(blind.getByRole("row")).toHaveCount(4);
  expect(Math.abs((await blind.boundingBox())!.width - compactWidth)).toBeLessThan(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

  await reference.getByRole("link", { name: "View leaderboard" }).click();
  await expect(back).toBeVisible();
  await expect(page.getByRole("button", { name: "AI grading", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("table").getByRole("row").nth(1)).toContainText("Test model Beta");
  await back.click();
  await expect(blind).toBeVisible();
  await expect(reference).toBeVisible();
  await expect(page.getByText("Awaiting results", { exact: true })).toHaveCount(0);
  await all.click();
  await expect(page.getByText("Awaiting results", { exact: true })).toBeVisible();
  await page.reload();
  await expect(all).toHaveAttribute("aria-pressed", "true");
  await expect(selector).toHaveCount(0);
  await expect(blind).toBeVisible();
  await expect(reference).toBeVisible();
  const params = new URL(page.url()).searchParams;
  expect(params.has("evaluation")).toBe(false);
  expect(params.has("run_id")).toBe(false);
  expect(requestedMethods).not.toContain("all");
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("completed public studies keep their real dates and appear above newer ongoing evaluations", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/api/platform/**", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:4173") return route.fallback();
    const path = url.pathname.slice(4);
    const method = url.searchParams.get("method");
    if (path === "/platform/evaluations" || path === "/platform/discovery") {
      const rankedOnly = path === "/platform/discovery" || url.searchParams.get("ranked_only") === "true";
      const items = completedFirstEvaluationsFixture.filter(item =>
        (!method || item.methods.some(value => value === method)) &&
        (!rankedOnly || Boolean(item.top_performing && (!method || item.top_performing.method === method))) &&
        (url.searchParams.get("unranked_only") !== "true" || !item.top_performing || Boolean(method && item.top_performing.method !== method)),
      ).sort(compareEvaluationResults); // the server sorts
      const offset = Number(url.searchParams.get("offset") || 0);
      const limit = Number(url.searchParams.get("limit") || 50);
      return route.fulfill({ json: { items: items.slice(offset, offset + limit), total: items.length } });
    }
    const evaluation = completedFirstEvaluationsFixture.find(item => path === `/platform/evaluations/${item.id}`);
    if (evaluation) return route.fulfill({ json: evaluation });
    const board = Object.values(overviewLeaderboardsFixture).find(item => path === `/platform/evaluations/${item.evaluation_id}/leaderboard` && item.method === method);
    if (board) return route.fulfill({ json: board });
    return route.fallback();
  });

  await page.goto("/find");
  const cards = page.getByRole("article");
  await expect(cards.nth(0).getByRole("heading", { level: 2 })).toHaveText(referenceAiEvaluationFixture.name);
  await expect(cards.nth(1).getByRole("heading", { level: 2 })).toHaveText(blindAiEvaluationFixture.name);
  await expect(cards.nth(2).getByRole("heading", { level: 2 })).toHaveText(ongoingHumanEvaluationFixture.name);
  await expect(cards.nth(1).getByText("15 AIs compared", { exact: true })).toBeVisible();
  await expect(cards.nth(2).getByText(/^(Voting open|Early result)$/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

  await cards.nth(1).getByRole("link", { name: blindAiEvaluationFixture.name, exact: true }).click();
  const full = page.getByRole("region", { name: `${blindAiEvaluationFixture.name} leaderboard`, exact: true });
  await expect(full.getByText("Completed", { exact: true })).toBeVisible();
  await expect(full.locator("time")).toHaveAttribute("datetime", "2026-12-14T22:30:00Z");
  await expect(full.getByRole("table").getByRole("row")).toHaveCount(16);

  await navigate(page, "Leaderboards");
  await expect(page.getByRole("combobox", { name: "Evaluation", exact: true })).toHaveCount(0);
  const previews = page.getByRole("region", { name: /, (AI grading|Human grading) leaderboard$/ });
  await expect(previews.nth(0)).toHaveAccessibleName(`${referenceAiEvaluationFixture.name}, AI grading leaderboard`);
  await expect(previews.nth(1)).toHaveAccessibleName(`${blindAiEvaluationFixture.name}, AI grading leaderboard`);
  await expect(previews.nth(2)).toHaveAccessibleName(`${ongoingHumanEvaluationFixture.name}, Human grading leaderboard`);
  await page.reload();
  await expect(previews.nth(0)).toHaveAccessibleName(`${referenceAiEvaluationFixture.name}, AI grading leaderboard`);
  await expect(previews.nth(1).locator("time")).toHaveAttribute("datetime", "2026-12-14T22:30:00Z");
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("resources are flat and Studio explains sign-in without redirecting public users", async ({ page }) => {
  await page.goto("/resources?type=guides&q=GEPA");
  await expect(page.getByRole("link", { name: /GEPA guide/ })).toBeVisible();
  await navigate(page, "Studio");
  await expect(page.getByText("Sign in to create an evaluation", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/studio$/);
});

test("main discovery controls have no serious accessibility violations", async ({ page }) => {
  await page.goto("/find");
  await expect(page.getByText("Test model Alpha", { exact: true })).toBeVisible();
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(result.violations.filter(item => item.impact === "critical" || item.impact === "serious")).toEqual([]);
});

test("a shared workflow can be read and downloaded on desktop and phones", async ({ page }) => {
  await page.goto("/resources?type=workflows");
  await expect(page.getByRole("heading", { name: "Synthetic translation workflow" })).toBeVisible();
  await page.getByText("View workflow", { exact: true }).click();
  await expect(page.getByText("Review the output with a specialist.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy setup", exact: true })).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download .md", exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("Synthetic-translation-workflow.md");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(result.violations.filter(item => item.impact === "critical" || item.impact === "serious")).toEqual([]);
});

test("language preferences persist across navigation and reload, but deep links override them", async ({ page }) => {
  await page.goto("/find");
  await openFilters(page);
  await page.getByLabel("Input language", { exact: true }).selectOption("bo");
  await page.getByLabel("Output language", { exact: true }).selectOption("same");
  await navigate(page, "Leaderboards");
  await openFilters(page);
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("bo");
  await expect(page.getByLabel("Output language", { exact: true })).toHaveValue("same");
  await page.reload();
  await openFilters(page);
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("bo");
  await expect(page.getByLabel("Output language", { exact: true })).toHaveValue("same");
  await page.goto("/leaderboards?input_language=en&output_language=en");
  await openFilters(page);
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("en");
  await expect(page.getByLabel("Output language", { exact: true })).toHaveValue("en");
  await page.goto("/leaderboards");
  await openFilters(page);
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("bo");
  await page.getByRole("button", { name: "Clear language and context filters" }).click();
  await navigate(page, "Find the best AI");
  // Wait for Find AI itself, so the filter button found is its own.
  await expect(page.getByRole("heading", { name: "Find the best AI for your task" })).toBeVisible();
  await openFilters(page);
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Output language", { exact: true })).toHaveValue("");
  await page.reload();
  await openFilters(page);
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("same-model configurations retain distinct names, versions and usage", async ({page}) => {
  await page.route("**/platform/evaluations/*/leaderboard*", route => route.fulfill({ json: {
    ...leaderboardFixture, method: "human",
    rows: leaderboardFixture.rows.slice(0, 2).map((row, i) => ({
      ...row, configuration_id: "cfg-" + i, model_id: "example/same",
      name: i ? "With glossary" : "Without glossary", harness: "direct-v1",
      skill_name: i ? "Translator" : null, package_hash: i ? "1234567890abcdef" : null,
      avg_tokens: 502, avg_latency_ms: 321,
    })),
  }}));
  await page.goto(`/leaderboards?evaluation=${evaluationFixture.id}&method=human`);
  const table = page.getByRole("table");
  await expect(table.getByText("example/same", {exact:true})).toHaveCount(2);
  await expect(table.getByText("direct-v1 · 1234567890ab")).toBeVisible();
  await expect(table.getByText("direct-v1 · Baseline")).toBeVisible();
  await expect(table.getByText("321 ms avg")).toHaveCount(2);
  await expect(table.getByText("502 tokens avg")).toHaveCount(2);
  const scan = await new AxeBuilder({page}).include("table").withTags(["wcag2a"]).analyze();
  expect(scan.violations).toEqual([]);
});

test("sidebar logo reveals its toggle in the same position on hover and focus", async ({page, isMobile}) => {
  test.skip(isMobile, "The mobile drawer has a persistent touch control.");
  await page.goto("/find");
  const close = page.getByRole("button", {name:"Close sidebar"});
  await expect(close).toBeVisible();
  const original = await close.boundingBox();
  await close.click();
  const open = page.getByRole("button", {name:"Open sidebar"});
  await page.mouse.move(400, 200);
  const logo = open.locator("img");
  await expect(logo).toHaveCSS("opacity","1");
  expect(await open.boundingBox()).toEqual(original);
  await open.hover();
  await expect(logo).toHaveCSS("opacity","0");
  await expect(open.getByText("Open sidebar")).toBeVisible();
  await page.mouse.move(400, 200);
  await open.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(open).toBeFocused();
  await expect(logo).toHaveCSS("opacity","0");
  await open.press("Enter");
  await expect(close).toBeVisible();
  expect(await close.boundingBox()).toEqual(original);
});

// Both the public Docs and the Markdown export use the consolidated reference sources.
test("a reader can open the migrated reference articles in Docs", async ({ page }) => {
  await page.goto("/docs?article=tasks%2Fbuddhist-knowledge-qa.md#reference");
  const reference = page.locator("#reference");
  await expect(reference.getByRole("heading", { name: "Buddhist Knowledge", exact: true })).toBeVisible();
  await expect(reference.getByText("Answer questions on Buddhist doctrine, history and practice correctly for a given tradition.", { exact: true })).toBeVisible();
  await reference.getByRole("link", { name: "All reference articles" }).click();
  await reference.getByRole("link", { name: "Buddhist Translation", exact: true }).click();
  await expect(reference.getByRole("heading", { name: "Buddhist Translation", exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/docs\?article=tasks%2Ftranslation\.md#reference/);
  const raw = await page.request.get("/llms/reference/tasks/translation.md");
  expect(raw.ok()).toBe(true);
  expect(await raw.text()).toContain("# Buddhist Translation");
});

// One canonical user constitution is served in Docs and the AI-readable export.
test("the User Constitution follows the WeBuddhist Method", async ({ page }) => {
  await page.goto("/docs#product-constitution");
  const section = page.locator("#product-constitution");
  await expect(section.getByRole("heading", { name: "User Constitution", exact: true })).toBeVisible();
  for (const name of ["Part 1. User reality", "🌍 Environment", "👥 User personas", "🎯 Primary jobs", "❤️ Urges", "🛤️ Existing solutions & journeys", "😣 Pains", "😊 Joys", "💬 User wishes", "🚧 Real constraints", "🔍 Evidence", "Part 2. Success measures", "🎯 Job success", "😣 Less pain", "😊 More joy"]) {
    await expect(section.getByRole("heading", { name, exact: true })).toBeVisible();
  }
  await expect(section.getByRole("heading", { name: /Product solutions|Solution Journal/ })).toHaveCount(0);
  const raw = await page.request.get("/llms/product-constitution.md");
  expect(raw.ok()).toBe(true);
  const markdown = await raw.text();
  expect(markdown).toContain("# User Constitution");
  expect(markdown).toContain("The WeBuddhist Method v2026.12.5");
  expect(markdown).toContain("Even high-level solution concepts");
  expect(markdown).not.toContain("Please create an evaluation and find out which AI translates them most reliably");
  expect(markdown).toContain("#### 🚧 Real constraints");
  expect(markdown).toContain("#### 💬 User wishes");
  expect(markdown).toContain("#### 🎯 Job success");
  expect(markdown).toContain("#### 😣 Less pain");
  expect(markdown).toContain("#### 😊 More joy");
  expect(markdown).not.toContain("Part 2. Desired experience");
  expect(markdown).not.toContain("## Prior solution hypotheses");
});
