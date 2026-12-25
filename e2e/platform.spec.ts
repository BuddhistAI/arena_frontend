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
  paperFixture,
  referenceAiEvaluationFixture,
} from "../src/test/platformFixtures";
import { compareEvaluationResults } from "../src/components/platform/platformUtils";

const sharedPaper = paperFixture({ id: "shared-paper", name: "Shared synthetic questions", access: "public", publisher: "test-maker", maker: "Test college", license: "CC BY 4.0", question_count: 2 });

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
    else if (path === "/platform/discovery/tasks") data = { items: [{ task: "translation", count: 1 }, { task: "toc_extraction", count: 1 }] };
    else if (path === "/platform/discovery" || path === "/platform/evaluations") data = { items: [evaluationFixture], total: 1 };
    else if (path === `/platform/evaluations/${evaluationFixture.id}`) data = evaluationFixture;
    else if (path.endsWith("/leaderboard")) data = { ...leaderboardFixture, method: url.searchParams.get("method") || "human" };
    else if (path === "/platform/resources") data = { items: [
      { id: "gepa", name: "GEPA guide", category: "guides", description: "A synthetic browser-test resource.", url: "https://example.org/gepa", languages: ["English"], tags: ["optimization"] },
      { id: "workflow", name: "Synthetic translation workflow", category: "workflows", description: "A synthetic workflow for browser tests, with no real model recommendation.", languages: ["bo", "en"], tags: ["translation"], workflow: { task: "translation", input_language: "bo", output_language: "en", model_ids: ["test/alpha"], skill_urls: [], steps: ["Prepare a glossary.", "Review the output with a specialist."], prompt: "Translate {passage} using the supplied glossary." }, evidence: null },
    ] };
    else if (path === "/platform/gaps") data = { items: [], counts: { retested: 0, writing: 0, confirmed: 0 }, total: 0 };
    else if (path === "/platform/papers") data = { items: [sharedPaper], total: 1 };
    else if (path === `/platform/papers/${sharedPaper.id}`) data = { ...sharedPaper, questions: [{ id: "q1", input: "What is refuge?" }, { id: "q2", input: "What is karma?" }], tests: [] };
    else if (path === "/platform/support") data = { partners: [], budget: { remaining_usd: null, spent_usd: null, reset_at: null, updated_at: null, source: null, status: "unknown" }, funding_url: null, donation_url: null, supporters: [] };
    else return route.fulfill({ status: 404, json: { detail: `Unexpected browser-test API route: ${path}` } });
    return route.fulfill({ json: data });
  });
});

async function openFilters(page: Page) {
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  // Best AI for your work keeps all but the task and language behind "More
  // filters"; the other pages fold their filters on phones.
  const button = page.getByRole("button", { name: /^(Search & filters|Filters|More filters)/ });
  if (await button.isVisible() && await button.getAttribute("aria-expanded") === "false") {
    await button.click();
  }
}

/** Opens a page of the top menu; below 1280 px the menu is behind "Menu". */
async function navigate(page: Page, name: string) {
  const mobile = page.getByRole("button", { name: "Menu", exact: true });
  if (await mobile.isVisible()) await mobile.click();
  // In the phone menu the link's name may be followed by its hint.
  await page.getByRole("navigation", { name: "Main menu", exact: true }).getByRole("link", { name }).click();
}

/** Opens a tab of the Test AIs row. */
async function evaluationsTab(page: Page, name: string) {
  await page.getByRole("navigation", { name: "Test AIs", exact: true }).getByRole("link", { name, exact: true }).click();
}

/** The language in the title of Best AI for your work, and the choice of another one. */
const languageButton = (page: Page, key: "language" | "from" = "language") => page.locator(`#find-${key}`);
async function pickLanguage(page: Page, name: string, key?: "language" | "from") {
  await languageButton(page, key).click();
  await page.getByRole("listbox").getByRole("option", { name }).click();
}

const fitsTheScreen = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

// Defaults first (NT, 2026-12-21): a small phone shows a first result
// before any refining.
for (const language of ["en", "bo"]) {
  test(`on a small phone the first result is on the first screen (${language})`, async ({ page }) => {
    await page.addInitScript((code) => window.localStorage.setItem("i18nextLng", code), language);
    await page.setViewportSize({ width: 360, height: 640 });
    for (const address of ["/find?output_language=en", "/find?task=translation&output_language=en"]) {
      await page.goto(address);
      await expect(page.getByRole("article").getByText("Test model Alpha", { exact: true }).first()).toBeInViewport({ ratio: 1 });
    }
    await page.goto("/tests");
    await expect(page.getByRole("heading", { level: 3 }).first()).toBeInViewport();
    // Test AIs opens with its two things to do: start a test, or grade answers.
    await page.goto("/evaluations");
    await expect(page.locator('main a[href="/evaluations/new"]').first()).toBeInViewport({ ratio: 1 });
    await expect(page.locator('main a[href="/evaluate"]').first()).toBeInViewport({ ratio: 1 });
    // A test that a card of Best AI for your work opens shows at once.
    await page.goto(`/evaluations?evaluation=${evaluationFixture.id}`);
    await expect(page.getByRole("heading", { name: "Translation test evaluation" }).first()).toBeInViewport();
  });
}

test("on the smallest phone a test opened from a link shows at once in Tibetan", async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem("i18nextLng", "bo"));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`/evaluations?evaluation=${evaluationFixture.id}`);
  await expect(page.getByRole("heading", { name: "Translation test evaluation" }).first()).toBeInViewport();
});

test("every main ranking has upright bars, best first, on a phone and a computer", async ({ page }) => {
  for (const [address, name] of [["/find", "Buddhist Translation"], ["/find?task=translation", evaluationFixture.name]]) {
    await page.goto(address);
    const bars = page.getByRole("list", { name: `Ranking: ${name}` }).getByRole("listitem");
    await expect(bars).toHaveCount(3);
    for (const [width, height] of [[360, 740], [1280, 900]]) {
      await page.setViewportSize({ width, height });
      // A person sees the first bar without scrolling, also when another kind of work has no result.
      await expect(bars.nth(0).locator("[data-bar]")).toBeInViewport({ ratio: 0.5 });
      const boxes = await bars.locator("[data-bar]").evaluateAll((marks) =>
        marks.map((mark) => { const box = mark.getBoundingClientRect(); return { left: box.left, height: box.height, bottom: Math.round(box.bottom) }; }));
      expect(boxes).toHaveLength(3);
      expect(boxes[1].left).toBeGreaterThan(boxes[0].left);
      expect(boxes[0].height).toBeGreaterThan(boxes[1].height);
      expect(boxes[1].height).toBeGreaterThan(boxes[2].height);
      expect(boxes[2].height).toBeGreaterThan(20);
      expect(new Set(boxes.map((box) => box.bottom)).size).toBe(1);
      expect(await fitsTheScreen(page)).toBe(true);
    }
  }
  // Pointing at a bar shows what is behind it; the full results hold it for everyone.
  const first = page.getByRole("list", { name: `Ranking: ${evaluationFixture.name}` }).getByRole("listitem").first();
  await first.hover();
  await expect(first.getByText("40 comparisons", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Full results" }).click();
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(4);
  await expect(page.getByRole("list", { name: `Ranking: ${evaluationFixture.name}` }).getByRole("listitem")).toHaveCount(3);
});

for (const language of ["en", "bo", "zh-Hans", "zh-Hant"]) {
  test(`on a small phone the first bar stays on the first screen, and the list of languages on the screen (${language})`, async ({ page }) => {
    await page.addInitScript((code) => window.localStorage.setItem("i18nextLng", code), language);
    await page.setViewportSize({ width: 360, height: 640 });
    for (const address of ["/find?output_language=en", "/find?task=translation&input_language=bo&output_language=en"]) {
      await page.goto(address);
      // Overview shows its first bar at once, a tab the name of the best AI.
      await expect(!address.includes("task=") ? page.locator("[data-bar]").first()
        : page.getByRole("article").getByText("Test model Alpha", { exact: true }).first()).toBeInViewport({ ratio: 1 });
      for (const key of ["from", "language"] as const) {
        if (!(await languageButton(page, key).count())) continue;
        await languageButton(page, key).click();
        await expect(page.getByRole("listbox")).toBeVisible();
        const box = (await page.getByRole("combobox", { expanded: true }).boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(360);
        expect(await fitsTheScreen(page)).toBe(true);
        expect(await page.evaluate(() => window.scrollX)).toBe(0);
        const scan = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa"]).analyze();
        expect(scan.violations.filter(item => item.impact === "critical" || item.impact === "serious")).toEqual([]);
        await page.keyboard.press("Escape");
        await expect(languageButton(page, key)).toBeFocused();
      }
    }
  });
}

test("on a phone the page of a test names the best AI on its first screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  // Most tests are graded in one way: then there is no choice above the answer.
  await page.route(`**/api/platform/evaluations/${evaluationFixture.id}`, (route) => route.fulfill({ json: { ...evaluationFixture, methods: ["human"] } }));
  await page.goto(`/evaluations?evaluation=${evaluationFixture.id}`);
  await expect(page.getByText("Best performance", { exact: true }).first()).toBeInViewport();
  await expect(page.getByText("Test model Alpha", { exact: true }).first()).toBeInViewport({ ratio: 1 });
});

test("Overview puts the kinds of work side by side on a computer, and under each other on a phone", async ({ page }) => {
  await page.goto("/find");
  const columns = page.getByRole("article");
  await expect(columns).toHaveCount(4);
  await expect(page.getByRole("list", { name: "Ranking: Buddhist Translation" }).getByRole("listitem")).toHaveCount(3);
  const boxes = () => columns.evaluateAll((all) => all.map((column) => { const { left, top } = column.getBoundingClientRect(); return [Math.round(left), Math.round(top)]; }));
  await page.setViewportSize({ width: 1280, height: 900 });
  expect(new Set((await boxes()).map(([, top]) => top)).size).toBe(1);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(new Set((await boxes()).map(([left]) => left)).size).toBe(1);
  expect(await fitsTheScreen(page)).toBe(true);
  // The full ranking opens at its start, also from far down the page.
  await page.getByRole("link", { name: /^All 3 AIs/ }).click();
  await expect(page).toHaveURL(/task=translation/);
  await expect(languageButton(page)).toBeInViewport();
  await expect(page.getByRole("article", { name: evaluationFixture.name }).getByText("Test model Alpha", { exact: true }).first()).toBeInViewport({ ratio: 1 });
});

test("Home shows a result, a question, news and a gap, and another result on request", async ({ page }) => {
  await page.route("**/platform/evaluations?*", (route) => route.fulfill({ json: { items: [evaluationFixture, { ...evaluationFixture, id: "knowledge", name: "Knowledge test", task: "question_answer" }], total: 2 } }));
  await page.route("**/platform/evaluations/*/evidence?*", (route) => route.fulfill({ json: { case_count: 50, items: [{ id: "1", input: "What is emptiness?" }] } }));
  await page.goto("/");
  const result = page.getByRole("region", { name: "Result of the day" });
  await expect(result.locator("[data-bar]")).toHaveCount(3);
  const list = () => result.getByRole("list").getAttribute("aria-label");
  const before = await list();
  await result.getByRole("button", { name: "Show another result" }).click();
  await expect.poll(list).not.toBe(before);
  await expect(result.getByRole("button", { name: "Show another result" })).toBeFocused();
  const now = page.getByRole("region", { name: "Now on BuddhistAI" });
  await expect(now.getByText("What is emptiness?")).toBeVisible();
  await expect(now.getByRole("heading", { level: 3 })).toHaveText(["Question of the day", "New", "Help needed"]);
  expect(await fitsTheScreen(page)).toBe(true);
  const scan = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(scan.violations).toEqual([]);
});

test("on a phone a ranking of many AIs moves sideways, by touch and by keyboard, and the page does not", async ({ page }) => {
  await page.route("**/platform/evaluations/*/leaderboard?*", (route) => route.fulfill({ json: { ...leaderboardFixture,
    rows: Array.from({ length: 18 }, (_, index) => ({ ...leaderboardFixture.rows[0], configuration_id: null, model_id: `many-${index}`, rank: index + 1, name: `Test model with a long name ${index + 1}`, score: 1200 - index * 20 })) } }));
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/find?task=translation");
  const row = page.getByRole("list", { name: `Ranking: ${evaluationFixture.name}` });
  await expect(row.getByRole("listitem")).toHaveCount(15);
  await expect(page.getByRole("link", { name: "All 18 AIs" })).toBeVisible();
  await row.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => row.evaluate((list) => list.scrollLeft)).toBeGreaterThan(0);
  expect(await fitsTheScreen(page)).toBe(true);
});

test("names of AIs under many bars are not cut inside a word, also with small text in the browser", async ({ page }) => {
  const names = ["DeepSeek V4.1 Flash 1214", "DeepSeek V5 Pro", "Gemini 4 Hydrogen", "Claude Sonnet 5.5", "ERNIE-5.5-Flash-Preview"];
  await page.route("**/platform/evaluations/*/leaderboard?*", (route) => route.fulfill({ json: { ...leaderboardFixture,
    rows: Array.from({ length: 15 }, (_, index) => ({ ...leaderboardFixture.rows[0], skill_name: null, configuration_id: null, model_id: `many-${index}`, rank: index + 1, name: names[index % 5], score: 1200 - index * 20 })) } }));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/find?task=translation");
  const row = page.getByRole("list", { name: `Ranking: ${evaluationFixture.name}` });
  await expect(row.getByRole("listitem")).toHaveCount(15);
  // A smaller size of text, with a smallest size of 12 px for the letters.
  for (const small of [false, true]) {
    if (small) await page.addStyleTag({ content: "html { font-size: 13px } [data-bar-name] { font-size: 12px !important }" });
    const cut = await row.locator("[data-bar-name]").evaluateAll((labels) => labels.flatMap((label) => {
      const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
      const words: string[] = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode())
        for (const match of node.textContent!.matchAll(/[^\s-]+/g)) {
          const range = document.createRange();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          if (new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size > 1) words.push(match[0]);
        }
      return words;
    }));
    expect(cut).toEqual([]);
  }
});

test("on a phone the menu opens and closes by keyboard, and Best AI for your work fits the screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/find");
  // The row of tasks is wider than the phone and scrolls sideways; the tab in use is in sight.
  const tasks = page.getByRole("navigation", { name: "What do you need AI to do?" });
  await tasks.getByRole("link", { name: /^Image transcription/ }).click();
  await expect(tasks.getByRole("link", { name: /^Image transcription/ })).toBeInViewport({ ratio: 1 });
  await tasks.getByRole("link", { name: "Overview" }).click();
  await expect(tasks.getByRole("link", { name: "Overview" })).toBeInViewport({ ratio: 1 });
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.focus();
  await menu.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Menu" });
  await expect(dialog.getByRole("navigation", { name: "Main menu" }).getByRole("link")).toHaveText([/^Best AI for your work/, /^Test AIs/, /^Exam papers for AI/, /^Improve AI/]);
  // Each name has a line that says what the page is for; the logo is the way Home.
  await expect(dialog.getByText("See which AI did best for your task and language.")).toBeVisible();
  await expect(dialog.getByRole("link", { name: "BuddhistAI" })).toHaveAttribute("href", "/");
  await expect(dialog.getByRole("link", { name: "What works", exact: true })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Best AI for your work" })).toHaveAttribute("aria-current", "page");
  await expect(dialog.getByRole("link", { name: "Report an AI mistake" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "About", exact: true })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Sign in" })).toBeVisible();
  await expect(dialog.getByRole("group", { name: "Language" }).getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(menu).toBeFocused();
  await openFilters(page);
  await page.getByLabel("Type of grading", { exact: true }).selectOption("ai");
  const filters = page.getByRole("button", { name: /^Filters/ });
  await expect(filters).toHaveAccessibleName(/1 filter on$/);
  await filters.click();
  await expect(filters).toHaveAttribute("aria-expanded", "false");
  const first = page.getByText("Test model Alpha", { exact: true }).first();
  await first.scrollIntoViewIfNeeded();
  await expect(first).toBeInViewport();
  expect(await fitsTheScreen(page)).toBe(true);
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
  await expect(page.getByRole("heading", { name: "Best AI for your Buddhist work" })).toBeVisible();
  await expect(page.getByText("Test model Alpha", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "More about: Buddhist Translation" }).click();
  await expect(page.getByText(/^Graded by everyone/).first()).toBeVisible();
  await navigate(page, "Test AIs");
  await expect(page.getByRole("heading", { level: 1, name: "Test AIs", exact: true })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: /^Grade answers/ }).click();
  await expect(page.getByRole("heading", { name: "Grade answers", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^More filters/ }).click();
  await expect(page.getByRole("combobox", { name: "Filter by type of grading" }).getByRole("option")).toHaveText(["Human grading", "AI grading", "Rule-based grading"]);
  expect(errors).toEqual([]);
});

test("Best AI for your work opens a task's tab and keeps the choice after a reload", async ({ page }) => {
  await page.goto("/find?output_language=bo");
  const tasks = page.getByRole("navigation", { name: "What do you need AI to do?" });
  const translation = tasks.getByRole("link", { name: "Buddhist Translation" });
  const asked = (tasksAsked: string) => page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname.endsWith("/platform/discovery") && url.searchParams.getAll("task").join() === tasksAsked;
  });
  let list = asked("translation");
  await translation.click();
  await list;
  await page.reload();
  await expect(translation).toHaveAttribute("aria-current", "true");
  await expect(languageButton(page)).toHaveAttribute("value", "bo");
  // Images and speech each have a tab.
  list = asked("ocr");
  await tasks.getByRole("link", { name: /^Image transcription/ }).click();
  await list;
  await expect(tasks.getByRole("link", { name: /^Image transcription/ })).toHaveAttribute("aria-current", "true");
  // The language of recordings and pages is a choice of its own.
  await expect(languageButton(page)).toHaveAttribute("value", "en");
  await pickLanguage(page, "Tibetan");
  // Clear filters keeps the task and the language; Back returns to the tab before.
  await openFilters(page);
  await page.getByLabel("Type of grading", { exact: true }).selectOption("ai");
  await page.getByRole("button", { name: "Clear filters" }).first().click();
  await expect(page).not.toHaveURL(/method=/);
  await expect(page).toHaveURL(/task=ocr&input_language=bo$/);
  await page.goBack();
  await expect(translation).toHaveAttribute("aria-current", "true");
  await tasks.getByRole("link", { name: "Overview" }).click();
  await expect(page).not.toHaveURL(/task=/);
});

test("language and context filters survive refresh", async ({ page }) => {
  await page.goto("/find");
  await pickLanguage(page, "Tibetan");
  await openFilters(page);
  await page.getByLabel("Language of the material", { exact: true }).selectOption("en");
  await page.getByRole("button", { name: "Context", exact: true }).click();
  await page.getByRole("button", { name: "Madhyamaka", exact: true }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Search context tags" }).press("Escape");
  await expect(page).toHaveURL(/tag=Madhyamaka/);
  await page.reload();
  await expect(languageButton(page)).toHaveAttribute("value", "bo");
  // A filter that is on opens the panel by itself.
  await expect(page.getByLabel("Language of the material", { exact: true })).toHaveValue("en");
  await expect(page.getByRole("button", { name: "Remove Madhyamaka" })).toBeVisible();
});

test("leaderboards render scoped results and retain horizontal scrolling on phones", async ({ page }) => {
  await page.goto(`/leaderboards?evaluation=${evaluationFixture.id}&method=human`);
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("table").getByText("Test model Gamma")).toBeVisible();
  await expect(page.getByRole("table").getByText("Not measured", { exact: true })).toBeVisible();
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
  const grading = page.getByRole("combobox", { name: "Type of grading", exact: true });
  const selector = page.getByRole("combobox", { name: "Test", exact: true });
  const back = page.getByRole("button", { name: "All tests", exact: true });
  const blind = page.getByRole("region", { name: `${blindAiEvaluationFixture.name}, AI grading leaderboard` });
  const reference = page.getByRole("region", { name: `${referenceAiEvaluationFixture.name}, AI grading leaderboard` });
  await expect(selector).toHaveCount(0);
  await openFilters(page);
  await expect(grading).toHaveValue("all");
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

  await reference.getByRole("link", { name: "View results" }).click();
  await expect(back).toBeVisible();
  // This test has one way of grading, so there is nothing to choose.
  await expect(page.getByRole("button", { name: "AI grading", exact: true })).toHaveCount(0);
  await expect(page.getByRole("table").getByRole("row").nth(1)).toContainText("Test model Beta");
  await back.click();
  await expect(blind).toBeVisible();
  await expect(reference).toBeVisible();
  await expect(page.getByText("Awaiting results", { exact: true })).toHaveCount(0);
  await openFilters(page);
  await grading.selectOption("all");
  await expect(page.getByText("Awaiting results", { exact: true })).toBeVisible();
  await page.reload();
  await openFilters(page);
  await expect(grading).toHaveValue("all");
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

test("completed public studies keep their real dates and appear above newer ongoing tests", async ({ page }) => {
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

  await page.goto("/find?task=question_answer");
  const cards = page.getByRole("article");
  await expect(cards.nth(0)).toHaveAccessibleName(referenceAiEvaluationFixture.name);
  await expect(cards.nth(1).getByRole("heading", { level: 3 })).toContainText(blindAiEvaluationFixture.name);
  await expect(cards.nth(2).getByRole("heading", { level: 3 })).toContainText(ongoingHumanEvaluationFixture.name);
  await expect(cards.nth(2).getByText("Open for grading · Early result, can still change", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

  await cards.nth(1).getByRole("link", { name: blindAiEvaluationFixture.name, exact: true }).click();
  const full = page.getByRole("region", { name: `${blindAiEvaluationFixture.name} leaderboard`, exact: true });
  await expect(full.getByText("Completed", { exact: true })).toBeVisible();
  await expect(full.locator("time")).toHaveAttribute("datetime", "2026-12-14T22:30:00Z");
  await expect(full.getByRole("table").getByRole("row")).toHaveCount(16);

  await navigate(page, "Test AIs");
  await page.getByRole("button", { name: "Tests with results" }).click();
  await expect(page.getByRole("combobox", { name: "Test", exact: true })).toHaveCount(0);
  const previews = page.getByRole("region", { name: /, (AI grading|Human grading) leaderboard$/ });
  await expect(previews.nth(0)).toHaveAccessibleName(`${referenceAiEvaluationFixture.name}, AI grading leaderboard`);
  await expect(previews.nth(1)).toHaveAccessibleName(`${blindAiEvaluationFixture.name}, AI grading leaderboard`);
  await expect(previews.nth(2)).toHaveAccessibleName(`${ongoingHumanEvaluationFixture.name}, Human grading leaderboard`);
  // The old address opens the list at once.
  await page.goto("/leaderboards");
  await expect(previews.nth(0)).toHaveAccessibleName(`${referenceAiEvaluationFixture.name}, AI grading leaderboard`);
  await expect(previews.nth(1).locator("time")).toHaveAttribute("datetime", "2026-12-14T22:30:00Z");
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("an old guides link opens What works, and Your tests explains sign-in without redirecting public users", async ({ page }) => {
  await page.goto("/resources?type=guides&q=GEPA");
  await expect(page).toHaveURL(/\/what-works\?type=guides&q=GEPA$/);
  await expect(page.getByRole("link", { name: /GEPA guide/ })).toBeVisible();
  await navigate(page, "Test AIs");
  await page.getByRole("main").getByRole("link", { name: /^Start a test/ }).click();
  await expect(page).toHaveURL(/\/evaluations\/new$/);
  await expect(page.getByText("Sign in to start a test", { exact: true })).toBeVisible();
  await page.goBack();
  await page.getByRole("main").getByRole("link", { name: /^Grade answers/ }).click();
  await evaluationsTab(page, "Your tests");
  await expect(page.getByText("Sign in to start a test", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/studio$/);
});

for (const [language, scheme] of [["en", "light"], ["en", "dark"], ["bo", "light"], ["bo", "dark"], ["zh-Hans", "light"], ["zh-Hant", "dark"]] as const) {
  test(`a ranking has no serious accessibility violations (${language}, ${scheme})`, async ({ page }) => {
    await page.addInitScript(([lng, theme]) => { localStorage.setItem("i18nextLng", lng); localStorage.setItem("app-theme", theme); }, [language, scheme]);
    await page.goto("/find?task=translation&output_language=en");
    await expect(page.locator("article ol").first().getByRole("listitem")).toHaveCount(3);
    const violations = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze())
      .violations.filter(item => item.impact === "critical" || item.impact === "serious");
    expect(await violations()).toEqual([]);
    expect(await fitsTheScreen(page)).toBe(true);
    // Without results in the language there are no bars, only links to the others.
    for (const address of ["/find?output_language=th", "/find?task=translation&output_language=th"]) {
      await page.goto(address);
      await expect(page.locator('main a[href*="input_language=bo"][href*="output_language=en"]')).toBeVisible();
      await expect(page.locator("[data-bar]")).toHaveCount(0);
      expect(await violations()).toEqual([]);
      expect(await fitsTheScreen(page)).toBe(true);
    }
    // The page of one test has the same chart, above its table.
    await page.goto(`/evaluations?evaluation=${evaluationFixture.id}&method=human`);
    await expect(page.locator("ol:has([data-bar])").getByRole("listitem")).toHaveCount(3);
    expect(await violations()).toEqual([]);
    expect(await fitsTheScreen(page)).toBe(true);
  });
}

test("main discovery controls have no serious accessibility violations", async ({ page }) => {
  await page.goto("/find");
  await expect(page.locator("article ol").first().getByRole("listitem")).toHaveCount(3);
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(result.violations.filter(item => item.impact === "critical" || item.impact === "serious")).toEqual([]);
});

for (const [path, heading] of [
  ["/", "Find the best AI for Buddhist work."],
  ["/report", "Report an AI mistake"],
  ["/evaluations", "Test AIs"],
  ["/evaluate?method=script", "Send your AI's answers"],
  ["/evaluations/help", "Get help with a test"],
  ["/tests", "Exam papers for AI"],
  ["/tests/new", "Create an exam paper"],
  ["/tests/paper/shared-paper", "Shared synthetic questions"],
  ["/evaluations/new", "Start a test"],
  ["/what-works", "What works"],
  ["/support", null],
] as const) {
  test(`${path} has no serious accessibility violations and fits the screen`, async ({ page }) => {
    await page.goto(path);
    if (heading) await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    else await page.getByRole("heading", { level: 1 }).first().waitFor();
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(result.violations.filter(item => item.impact === "critical" || item.impact === "serious")).toEqual([]);
    expect(await fitsTheScreen(page)).toBe(true);
  });
}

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
  await page.goto("/find?task=translation");
  await pickLanguage(page, "Tibetan", "from");
  await expect(page).toHaveURL(/input_language=bo/);
  await pickLanguage(page, "English");
  await navigate(page, "Test AIs");
  // Wait for the new page: the first page's own "More filters" button must not be the one clicked.
  await expect(page.getByRole("heading", { level: 1, name: "Test AIs" })).toBeVisible();
  await page.getByRole("button", { name: "Tests with results" }).click();
  await openFilters(page);
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("bo");
  await expect(page.getByLabel("Output language", { exact: true })).toHaveValue("en");
  await page.reload();
  await page.getByRole("button", { name: "Tests with results" }).click();
  await openFilters(page);
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("bo");
  await expect(page.getByLabel("Output language", { exact: true })).toHaveValue("en");
  await page.goto("/leaderboards?input_language=en&output_language=en");
  await openFilters(page);
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("en");
  await expect(page.getByLabel("Output language", { exact: true })).toHaveValue("en");
  await page.goto("/leaderboards");
  await openFilters(page);
  await expect(page.getByLabel("Input language", { exact: true })).toHaveValue("bo");
  await page.getByRole("button", { name: "Clear language and context filters" }).click();
  await navigate(page, "Best AI for your work");
  await expect(page.getByRole("heading", { name: "Best AI for your Buddhist work" })).toBeVisible();
  // Its own choice stays, because it only decides what comes first.
  await page.getByRole("navigation", { name: "What do you need AI to do?" }).getByRole("link", { name: "Buddhist Translation" }).click();
  await expect(languageButton(page, "from")).toHaveAttribute("value", "bo");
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

test("a visitor walks the three steps, from an exam paper to the results", async ({ page }) => {
  await page.goto("/");
  const how = page.getByRole("region", { name: "How it works" });
  await expect(how.getByRole("listitem")).toHaveCount(3);
  await how.getByRole("link", { name: "Choose or create an exam paper" }).click();
  await expect(page).toHaveURL(/\/tests$/);
  await expect(page.getByRole("heading", { level: 1, name: "Exam papers for AI" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Next: Test AIs" }).getByRole("link", { name: "Start a test" })).toHaveAttribute("href", "/evaluations/new");
  await page.goto("/evaluations");
  await expect(page.getByRole("heading", { level: 1, name: "Test AIs" })).toBeVisible();
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: /^Start a test/ })).toHaveAttribute("href", "/evaluations/new");
  await expect(main.getByRole("link", { name: /^Grade answers/ })).toHaveAttribute("href", "/evaluate");
  // Grading is the main action, so it stands first.
  await expect(main.getByRole("link", { name: /^(Grade answers|Start a test)/ })).toHaveText([/^Grade answers/, /^Start a test/]);
  await page.getByRole("region", { name: /^Next: Best AI/ }).getByRole("link", { name: "See the results" }).click();
  await expect(page).toHaveURL(/\/find$/);
  await page.getByRole("link", { name: "How we test" }).filter({ visible: true }).click();
  await expect(how.getByRole("heading", { level: 2 })).toBeInViewport();
  await page.goBack();
  // The way back to step 1, for people whose work has no test yet.
  await page.getByRole("region", { name: "Your work is not here yet?" }).getByRole("link", { name: "Create an exam paper" }).click();
  await expect(page).toHaveURL(/\/tests\/new$/);
  await expect(page.getByRole("heading", { level: 1, name: "Create an exam paper" })).toBeInViewport();
});

test("a test opened from a result shows that test first, with its way to grade", async ({ page }) => {
  await page.goto(`/evaluations?evaluation=${evaluationFixture.id}`);
  await expect(page.getByRole("heading", { name: evaluationFixture.name }).first()).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Grade answers" }).last()).toHaveAttribute("href", new RegExp(`evaluation=${evaluationFixture.id}`));
  // The general parts of Test AIs stay out of the way of one result.
  await expect(page.getByRole("link", { name: /^Start a test/ })).toHaveCount(0);
});

test("results show the logo of each model's maker, or the first letter of the name", async ({ page }) => {
  const rows = [
    { ...leaderboardFixture.rows[0], model_id: "google/gemini-test", name: "Gemini test model" },
    { ...leaderboardFixture.rows[1], model_id: "openai/gpt-test", name: "GPT test model" },
    leaderboardFixture.rows[2],
  ];
  const evaluation = {
    ...evaluationFixture,
    top_performing: { ...evaluationFixture.top_performing!, model_id: rows[0].model_id, name: rows[0].name },
    best_value: { ...evaluationFixture.best_value!, model_id: rows[1].model_id, name: rows[1].name },
  };
  await page.route("**/api/platform/**", async (route) => {
    const path = new URL(route.request().url()).pathname.slice(4);
    if (path === "/platform/discovery" || path === "/platform/evaluations") return route.fulfill({ json: { items: [evaluation], total: 1 } });
    if (path === `/platform/evaluations/${evaluation.id}`) return route.fulfill({ json: evaluation });
    if (path.endsWith("/leaderboard")) return route.fulfill({ json: { ...leaderboardFixture, rows } });
    return route.fallback();
  });
  const logos = page.getByRole("main").locator('img[src^="/model-logos/"]');
  // A logo that does not load has no width of its own.
  const loaded = () => logos.evaluateAll((images) => images.map((image) => [image.getAttribute("src"), (image as HTMLImageElement).naturalWidth > 0]));
  const both = [["/model-logos/google.svg", true], ["/model-logos/openai.svg", true]];
  // Once at the picks and once at the bars; the page of the test also has the table.
  await page.goto("/find?task=translation");
  await expect.poll(loaded).toEqual([...both, ...both]);
  await page.goto(`/evaluations?evaluation=${evaluation.id}`);
  await expect.poll(loaded).toEqual([...both, ...both, ...both]);
  const third = page.getByRole("row").filter({ hasText: "Test model Gamma" });
  await expect(third.locator("span[aria-hidden=true]").getByText("T", { exact: true })).toBeVisible();
});

test("clearing the filters keeps an AI builder on the page to submit answers", async ({ page }) => {
  await page.goto("/evaluate?method=script&task=ocr");
  await expect(page.getByRole("heading", { level: 1, name: "Send your AI's answers" })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/evaluate\?method=script$/);
  await expect(page.getByRole("heading", { level: 1, name: "Send your AI's answers" })).toBeVisible();
  // The type of grading is the page itself, so nothing is left to clear.
  await expect(page.getByRole("button", { name: "Clear filters" })).toHaveCount(0);
});

test("the header marks the current page, and every page stays reachable from the menu or the footer", async ({ page, isMobile }) => {
  test.skip(isMobile, "The phone menu is tested above.");
  await page.goto("/evaluate");
  const menu = page.getByRole("navigation", { name: "Main menu", exact: true });
  await expect(menu.getByRole("link")).toHaveText(["Best AI for your work", "Test AIs", "Exam papers for AI", "Improve AI"]);
  await expect(menu.getByRole("link", { name: "Test AIs" })).toHaveAttribute("aria-current", "page");
  const tabs = page.getByRole("navigation", { name: "Test AIs", exact: true });
  await expect(tabs.getByRole("link")).toHaveText(["All tests", "Grade answers", "Your tests", "Get help with a test"]);
  await expect(tabs.getByRole("link", { name: "Grade answers" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: "Report an AI mistake" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
  const footer = page.getByRole("navigation", { name: "More about BuddhistAI" });
  for (const [name, path] of [["What works", "/what-works"], ["About", "/about"], ["Partners", "/partners"], ["Support", "/support"], ["Docs", "/docs"], ["Resources", "/resources"]])
    await expect(footer.getByRole("link", { name, exact: true })).toHaveAttribute("href", path);
  await page.goto("/about");
  await expect(menu.locator("[aria-current=page]")).toHaveCount(0);
  await expect(tabs).toHaveCount(0);
});

test("old addresses open their new pages", async ({ page }) => {
  await page.goto("/?task=translation&input_language=bo");
  await expect(page).toHaveURL(/\/find\?task=translation&input_language=bo$/);
  await expect(page.getByRole("link", { name: "Buddhist Translation" })).toHaveAttribute("aria-current", "true");
  await page.goto("/resources/test-sets");
  await expect(page).toHaveURL(/\/tests$/);
  await expect(page.getByRole("heading", { level: 1, name: "Exam papers for AI" })).toBeVisible();
  await page.goto("/benchmarks?kind=exam-papers");
  await expect(page).toHaveURL(/\/tests\?kind=exam-papers$/);
  await expect(page.getByRole("button", { name: "Questions only" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/studio?action=create&task=translation&input_language=bo&output_language=en");
  await expect(page).toHaveURL(/\/tests\/new\?kind=translations&input_language=bo&output_language=en$/);
  await page.goto("/studio?action=create");
  await expect(page).toHaveURL(/\/evaluations\/new$/);
  await page.goto("/benchmarks?method=human");
  await expect(page).toHaveURL(/\/evaluate\?method=human$/);
  await expect(page.getByRole("heading", { name: "Grade answers", exact: true })).toBeVisible();
  await page.goto(`/leaderboards?evaluation=${evaluationFixture.id}&method=human`);
  await expect(page.getByRole("table")).toBeVisible();
  await page.goto("/resources?type=workflows");
  await expect(page).toHaveURL(/\/what-works\?type=workflows$/);
});

test("a visitor reports an AI mistake without an account", async ({ page }) => {
  let sent: Record<string, unknown> | null = null;
  await page.route("**/api/platform/mistake-reports", async route => {
    sent = route.request().postDataJSON();
    await route.fulfill({ status: 201, json: { reference: "R-E2E01", status: "new", created_at: "2026-12-20T00:00:00Z", linked_to_account: false } });
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Report an AI mistake" }).first().click();
  await page.getByRole("radio", { name: "Buddhist Translation" }).check();
  await page.getByLabel("Your question, or the passage you gave").fill("A synthetic test passage.");
  await page.getByLabel("The answer of the AI").fill("A synthetic wrong answer.");
  await page.getByLabel("What seems wrong, and why?").fill("A synthetic reason.");
  await page.getByRole("checkbox", { name: /^I may share this text/ }).check();
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByText(/^Reference: R-E2E01\./)).toBeVisible();
  expect(sent).toMatchObject({ task: "translation", may_share: true, question: "A synthetic test passage." });
  expect(sent).not.toHaveProperty("leave_empty");
});

test("a funder chooses a purpose, gets a reference and opens the payment page", async ({ page }) => {
  await page.route("**/api/platform/support", route => route.fulfill({ json: {
    partners: [], budget: { remaining_usd: null, spent_usd: null, reset_at: null, updated_at: null, source: null, status: "unknown" },
    funding_url: null, donation_url: "https://donate.example.test/synthetic", supporters: [{ name: "Synthetic donor" }],
  } }));
  await page.route("**/api/platform/support/gifts", route => route.fulfill({ status: 201, json: {
    reference: "G-E2E01", status: "started", payment_url: "https://donate.example.test/synthetic?client_reference_id=G-E2E01",
  } }));
  await page.goto("/");
  await expect(page.getByText("Synthetic donor")).toBeVisible();
  await expect(page.getByRole("region", { name: "Sponsors and partners" }).getByRole("link", { name: "Buddha Educational Foundation" })).toHaveAttribute("href", "https://www.budaedu.org/");
  await page.getByRole("link", { name: /^Fund human graders/ }).click();
  await expect(page).toHaveURL(/\/support\?fund=graders#give$/);
  await expect(page.getByRole("radio", { name: /^Human graders/ })).toBeChecked();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(/^Your wish is saved\. Reference: G-E2E01\./)).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the payment page" })).toHaveAttribute("href", "https://donate.example.test/synthetic?client_reference_id=G-E2E01");
});

test("a project team gets a proposed plan and can create its paper", async ({ page }) => {
  await page.goto("/evaluations/help");
  await page.getByLabel("What do you want to find out?").fill("Which AI translates our prayers best?");
  await page.getByLabel("Task", { exact: true }).selectOption("translation");
  await page.getByRole("radio", { name: "My own material" }).check();
  await page.getByRole("radio", { name: "Yes", exact: true }).check();
  await page.getByRole("radio", { name: "I have qualified people" }).check();
  await page.getByRole("button", { name: "See the proposed plan" }).click();
  await expect(page.getByRole("heading", { name: "Grading: Human grading by your graders" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Create the exam paper/ })).toHaveAttribute("href", /^\/tests\/new\?kind=translations/);
  expect(await fitsTheScreen(page)).toBe(true);
});

test("the header fits at 1280 px in every language", async ({ page, isMobile }) => {
  test.skip(isMobile, "Desktop header only.");
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const language of ["en", "bo", "zh-Hans", "zh-Hant"]) {
    await page.addInitScript((code) => window.localStorage.setItem("i18nextLng", code), language);
    await page.goto("/");
    const menu = page.getByRole("navigation", { name: /./ }).first();
    await expect(menu).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await page.evaluate(() => document.fonts.ready);
    expect(await fitsTheScreen(page)).toBe(true);
    const header = await page.locator("header").first().boundingBox();
    expect(header!.height).toBeLessThanOrEqual(65);
    // Signed in, the account button shows the name (up to 192 px), wider than
    // "Sign in": the row keeps room for it, and for a 17 px scrollbar on
    // desktops that show one.
    const { room, account } = await page.evaluate(() => {
      const row = document.querySelector("header > div") as HTMLElement;
      const style = getComputedStyle(row);
      const used = [...row.children].reduce((sum, child) => sum + child.getBoundingClientRect().width, 0)
        + parseFloat(style.columnGap) * (row.children.length - 1);
      const signIn = row.querySelector("[data-account-slot]") as HTMLElement;
      return {
        room: row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - used,
        account: signIn.getBoundingClientRect().width,
      };
    });
    expect(room).toBeGreaterThanOrEqual(192 - account + 17);
  }
});

test("a reader changes language and appearance from the globe menu, and the choice stays", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    // The menu's own name changes with the language.
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("group", { name: "Language" }).getByRole("button", { name: "བོད་ཡིག" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "bo");
    await dialog.getByRole("group", { name: "ཕྱི་ཚུལ།" }).getByRole("button", { name: "ནག་མདོག" }).click();
  } else {
    await page.getByRole("button", { name: /^Language and appearance/ }).click();
    await page.getByRole("menuitemradio", { name: /Tibetan/ }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "bo");
    await expect(page.getByRole("navigation", { name: "དཀར་ཆག་གཙོ་བོ།" }).getByRole("link").first()).toBeVisible();
    await page.getByRole("button", { name: /བོད་ཡིག/ }).click();
    await page.getByRole("menuitemradio", { name: "ནག་མདོག" }).click();
  }
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "bo");
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("the globe menu stays inside small screens and passes an accessibility scan", async ({ page, isMobile }) => {
  test.skip(isMobile, "Sizes are set here.");
  for (const [width, language] of [[320, "en"], [320, "bo"], [360, "bo"], [1280, "zh-Hans"]] as const) {
    await page.addInitScript((code) => window.localStorage.setItem("i18nextLng", code), language);
    await page.setViewportSize({ width, height: 640 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    expect(await fitsTheScreen(page), `header at ${width} px in ${language}`).toBe(true);
    await page.locator('header button[aria-haspopup="menu"]').click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    const box = (await menu.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(640);
    const scan = await new AxeBuilder({ page }).include('[role="menu"]').withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(scan.violations).toEqual([]);
    await page.keyboard.press("Escape");
  }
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

// Signing in happens on another site, so a signed-in person is made up here:
// the dev server serves this module, and the browser gets this one instead.
async function signIn(page: Page) {
  await page.route("**/src/auth/use-auth-hook.ts*", (route) => route.fulfill({ contentType: "text/javascript", body: `
    const auth = { isAuthenticated: true, isLoading: false, error: null, currentUser: { id: "test-user", email: "test@example.org", name: "Test person" },
      getToken: async () => "synthetic-test-token", login() {}, logout() {} };
    export const useAuth = () => auth;` }));
}

for (const [language, scheme] of [["en", "light"], ["bo", "dark"]] as const) {
  test(`a person creates a paper and starts a test graded by people and an AI (${language}, ${scheme})`, async ({ page }) => {
    await signIn(page);
    await page.addInitScript(([lng, theme]) => { localStorage.setItem("i18nextLng", lng); localStorage.setItem("app-theme", theme); }, [language, scheme]);
    await page.setViewportSize({ width: 360, height: 740 });
    const paper = paperFixture({ id: "my-paper", name: "My questions", owned: true, question_count: 2 });
    const ais = ["one", "two", "judge"].map((id) => ({ id: `test/${id}`, name: `Test ${id}`, provider: "OpenRouter", released_at: "2026-01-01", prompt_price_per_million: "1", completion_price_per_million: "2" }));
    const made = { ...evaluationFixture, id: "my-test", name: paper.name, status: "draft", can_manage: true, methods: ["human", "ai"], shared_answers: true, answers_ready: false,
      model_ids: ["test/one", "test/two"], judge_model_ids: ["test/judge"], rubric: "Correct.", prompt: "Answer.", dataset_case_count: 2, paper: { id: paper.id, name: paper.name, version: 1 }, result_summary: null, top_performing: null, best_value: null };
    let saved: Record<string, unknown> = {};
    await page.route("**/api/**", (route) => {
      const path = new URL(route.request().url()).pathname.slice(4);
      const post = route.request().method() === "POST";
      if (path === "/platform/papers") return route.fulfill({ json: post ? paper : { items: [paper, sharedPaper], total: 2 } });
      if (path === "/platform/papers/my-paper") return route.fulfill({ json: { ...paper, questions: [{ id: "1", input: "What is refuge?" }, { id: "2", input: "What is karma?" }], tests: [] } });
      if (path.endsWith("/available-models") || path.endsWith("/models")) return route.fulfill({ json: { models: ais } });
      if (path.includes("suggest")) return route.fulfill({ json: { contestants: ais.slice(0, 2).map(({ id, name }) => ({ model_id: id, name })), judges: [{ model_id: "test/judge", name: "Test judge" }] } });
      if (path === "/platform/evaluations" && post) { saved = route.request().postDataJSON(); return route.fulfill({ json: made }); }
      if (path === "/platform/evaluations/my-test") return route.fulfill({ json: made });
      return route.fallback();
    });
    const passes = async () => {
      expect(await fitsTheScreen(page)).toBe(true);
      const scan = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(scan.violations).toEqual([]);
    };

    await page.goto("/tests/new");
    const main = page.getByRole("main");
    await main.getByRole("textbox").first().fill("What is refuge?\nWhat is karma?");
    await main.getByRole("textbox").nth(1).fill(paper.name);
    // An explanation opens in the page, by keyboard too, and covers nothing.
    const info = main.locator("button[aria-expanded]").first();
    await info.focus();
    await page.keyboard.press("Enter");
    await expect(info).toHaveAttribute("aria-expanded", "true");
    await passes();
    await page.keyboard.press("Escape");
    await expect(info).toHaveAttribute("aria-expanded", "false");
    await main.locator("button[type=submit]").click();
    await expect(page).toHaveURL(/\/tests\/paper\/my-paper\?saved=1$/);
    await expect(page.getByRole("heading", { level: 1, name: paper.name })).toBeVisible();
    await expect(main.getByText("What is karma?")).toBeVisible();
    await passes();

    // Test opens the longer form: the paper is chosen, so three steps are left.
    await main.locator('a[href="/studio?action=create&source=skill&paper=my-paper"]').first().click();
    await expect(main.locator('[data-step="2"]')).toBeVisible();
    await expect(main.locator('[data-step="1"], [data-step="4"]')).toHaveCount(0);
    await passes();

    // People and an AI judge together are chosen on the short form.
    await page.goto("/evaluations/new?paper=my-paper");
    await expect(main.getByText("Test two").first()).toBeVisible();
    await main.locator('label:has(input[value="ai"])').click();
    await passes();
    await main.locator("button[type=submit]").click();
    await expect(page).toHaveURL(/\/studio\?evaluation=my-test/);
    expect(saved).toMatchObject({ paper_id: "my-paper", methods: ["human", "ai"], model_ids: ["test/one", "test/two"], judge_model_ids: ["test/judge"] });
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await passes();
  });
}

for (const [language, scheme] of [["en", "light"], ["bo", "dark"]] as const) {
  test(`a person adds recordings first and their correct texts later (${language}, ${scheme})`, async ({ page }) => {
    await signIn(page);
    await page.addInitScript(([lng, theme]) => { localStorage.setItem("i18nextLng", lng); localStorage.setItem("app-theme", theme); }, [language, scheme]);
    await page.setViewportSize({ width: 360, height: 740 });
    const table = (content: string) => ({ name: "clips.csv", mimeType: "text/csv", buffer: Buffer.from(content) });
    const nobody = { human: false, ai: false, program: false, gemba: false, key_for_judge: false };
    let paper = paperFixture({ id: "clips", name: "Teachings", owned: true, kind: "recordings", task: "transcription", question_count: 3, answered_count: 0, practice_count: 1, has_key: false, grading: nobody });
    let answers: Array<string | null> = [null, null, null];
    let sent = "";
    await page.route("**/api/**", (route) => {
      const path = new URL(route.request().url()).pathname.slice(4);
      if (path === "/platform/papers" && route.request().method() === "POST") return route.fulfill({ json: paper });
      if (path === "/platform/papers/clips/answers") {
        sent = route.request().postData() ?? "";
        answers = ["ཀ", "ཁ", null];
        paper = { ...paper, version: 2, answered_count: 2, has_key: true, grading: { ...nobody, program: true } };
        return route.fulfill({ json: paper });
      }
      if (path === "/platform/papers/clips") return route.fulfill({ json: { ...paper, tests: [],
        questions: answers.map((answer, index) => ({ id: `${index + 1}`, input: `talk-${index + 1}.mp3`, file: `talk-${index + 1}.mp3`, set: index === 2 ? "practice" : "test", answer })) } });
      return route.fallback();
    });
    const passes = async () => {
      expect(await fitsTheScreen(page)).toBe(true);
      const scan = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(scan.violations).toEqual([]);
    };

    await page.goto("/tests/new?kind=recordings");
    const main = page.getByRole("main");
    await main.locator("input[type=file]").first().setInputFiles(table("file,answer,set\ntalk-1.mp3,,test\ntalk-2.mp3,,\ntalk-3.mp3,,practice\n"));
    await main.locator('input[type=file][accept*="zip"]').setInputFiles({ name: "clips.zip", mimeType: "application/zip", buffer: Buffer.from("zip") });
    await main.locator("input[required], input[maxlength]").first().fill("Teachings");
    await passes();
    await main.locator("button[type=submit]").click();
    await expect(page).toHaveURL(/\/tests\/paper\/clips\?saved=1$/);

    // No test can start yet: the button adds the texts instead.
    await expect(main.locator('a[href*="paper=clips"]')).toHaveCount(0);
    await main.locator("button[aria-expanded=false]").first().click();
    const form = main.locator("form").first();
    await expect(form.getByRole("heading")).toBeFocused();
    await form.locator("input[type=file]").setInputFiles(table("file,answer\ntalk-1.mp3,ཀ\ntalk-2.mp3,ཁ\n"));
    await expect(form.getByRole("status").first()).toContainText("2");
    await passes();
    await form.locator("button[type=submit]").click();
    await expect(main.locator('a[href="/evaluations/new?paper=clips"]').first()).toBeVisible();
    expect(sent).toContain('name="answers_file"');
    await passes();
  });
}

for (const [language, scheme] of [["en", "light"], ["bo", "dark"]] as const) {
  test(`a person corrects a recording's text on a phone and it is saved by itself (${language}, ${scheme})`, async ({ page }) => {
    await signIn(page);
    await page.addInitScript(([lng, theme]) => { localStorage.setItem("i18nextLng", lng); localStorage.setItem("app-theme", theme); }, [language, scheme]);
    await page.setViewportSize({ width: 360, height: 740 });
    const files = ["a.wav", "b.wav"].map((file) => ({ file, set: "test", status: "open", check: null, saved: false }));
    const saved: Array<{ file: string; text: string; status: string; revision: number }> = [];
    await page.route("**/api/**", (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname.slice(4);
      if (path === "/platform/papers/clips/texts") {
        if (route.request().method() === "GET") return route.fulfill({ json: { role: "owner", name: "Teachings", kind: "recordings", language: "bo", rules: "Numbers as words", files, to_publish: 0, checkers: [] } });
        const body = route.request().postDataJSON();
        saved.push(body);
        files.find(({ file }) => file === body.file)!.status = body.status;
        return route.fulfill({ json: { revision: body.revision + 1, status: body.status, check: null } });
      }
      if (path === "/platform/papers/clips/texts/item") return route.fulfill({ json: { file: url.searchParams.get("file"), set: "test", status: "open", text: "བཀྲ་ཤིས།", revision: 0, draft: "A", drafts: [{ label: "A", text: "བཀྲ་ཤིས།" }, { label: "B", text: "བཀྲ་ཤིས་བདེ་ལེགས།" }], check: null } });
      if (path === "/platform/papers/clips/texts/media") return route.fulfill({ contentType: "audio/wav", body: Buffer.from("524946462400000057415645666d74201000000001000100401f0000803e0000020010006461746100000000", "hex") });
      return route.fallback();
    });
    await page.goto("/tests/paper/clips/correct");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 2 })).toHaveText("a.wav");
    await main.locator("textarea").fill("བཀྲ་ཤིས་བདེ་ལེགས");
    await expect.poll(() => saved.length).toBe(1);
    expect(saved[0]).toMatchObject({ file: "a.wav", text: "བཀྲ་ཤིས་བདེ་ལེགས", status: "started", revision: 0 });
    expect(await fitsTheScreen(page)).toBe(true);
    const scan = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(scan.violations).toEqual([]);
    await main.locator("button:has(svg.lucide-check)").click();
    await expect(main.getByRole("heading", { level: 2 })).toHaveText("b.wav");
    expect(saved[1]).toMatchObject({ file: "a.wav", status: "done", revision: 1 });
  });
}

for (const [language, scheme] of [["en", "light"], ["bo", "dark"]] as const) {
  test(`an expert grades four answers on one screen and notes the wrong words (${language}, ${scheme})`, async ({ page }) => {
    await signIn(page);
    await page.addInitScript(([lng, theme]) => { localStorage.setItem("i18nextLng", lng); localStorage.setItem("app-theme", theme); }, [language, scheme]);
    const questions = ["1", "2"].map((id) => ({ id, input: `Synthetic question ${id}?`, answers: 4, status: "open" }));
    const answers = ["A", "B", "C", "D"].map((label) => ({ id: label, label, text: `Synthetic answer ${label} about **emptiness**.`, grade: null }));
    const saved: Array<{ question: string; grades: Array<Record<string, unknown>> }> = [];
    await page.route("**/api/platform/papers/truths/grades**", (route) => {
      const url = new URL(route.request().url());
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        saved.push(body);
        return route.fulfill({ json: { id: body.question, input: "", answers: answers.map((answer) => {
          const grade = body.grades.find((sent: { answer: string }) => sent.answer === answer.id);
          return grade ? { ...answer, grade: { ...grade, marks: [], revision: grade.revision + 1 } } : answer;
        }) } });
      }
      if (url.pathname.endsWith("/item")) return route.fulfill({ json: { id: url.searchParams.get("question"), input: "", answers } });
      return route.fulfill({ json: { role: "expert", name: "Two truths", kind: "written", language: "en", questions } });
    });
    await page.goto("/tests/paper/truths/grade");
    const main = page.getByRole("main");
    const regions = main.locator("section");
    await expect(regions).toHaveCount(4);
    await main.locator("mark, span[data-offset]", { hasText: "emptiness" }).first().dblclick();
    await expect(regions.first().locator("textarea").first()).toBeFocused();
    await page.keyboard.type("Empty of what?");
    for (let place = 0; place < 4; place += 1) {
      await regions.nth(place).getByRole("radio").first().check();
      await regions.nth(place).locator("input[inputmode=numeric]").fill("80");
    }
    const scan = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(scan.violations).toEqual([]);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/grade-${language}.png`, fullPage: true });
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await fitsTheScreen(page)).toBe(true);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/grade-${language}-phone.png` });
    await main.locator("button:has(svg.lucide-check)").click();
    await expect(main.getByRole("heading", { level: 2 })).toHaveText("Synthetic question 2?");
    const sent = saved.flatMap(({ grades }) => grades);
    expect(new Set(sent.map(({ answer }) => answer))).toEqual(new Set(["A", "B", "C", "D"]));
    expect(sent.filter(({ answer }) => answer === "A").at(-1)).toMatchObject({ score: 80, verdict: "correct", marks: [{ start: 27, end: 36, note: "Empty of what?" }] });
  });
}

for (const [language, scheme] of [["en", "dark"], ["bo", "light"]] as const) {
  test(`a person confirms one proposed answer and fixes the next (${language}, ${scheme})`, async ({ page }) => {
    await signIn(page);
    await page.addInitScript(([lng, theme]) => { localStorage.setItem("i18nextLng", lng); localStorage.setItem("app-theme", theme); }, [language, scheme]);
    const saved: Array<Record<string, unknown>> = [];
    const done = (id: string) => saved.some(({ question }) => question === id);
    const item = (id: string) => ({ id, input: `Synthetic question ${id}?`, paper_answer: null, notes: [{ answer: "B", words: "nothing", note: "This is nihilism." }], answers: [{
      id: `${id}-a`, tradition: "", text: "All things are **empty of self**.", guide: { must: ["Empty of self"], wrong: ["Says that nothing exists"], sources: [] }, began_with: "All things are nothing.",
      changes: [{ before: "nothing", after: "empty of self", note: "This is nihilism." }], status: done(id) ? "confirmed" : "proposed", confirmed_by: done(id) ? "pema" : null,
      confirmed_at: done(id) ? "2026-12-25T09:00:00" : null, revision: 1 }] });
    await page.route("**/api/platform/papers/truths/key**", (route) => {
      const url = new URL(route.request().url());
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        saved.push(body);
        return route.fulfill({ json: item(body.question) });
      }
      if (url.pathname.endsWith("/item")) return route.fulfill({ json: item(url.searchParams.get("question")!) });
      return route.fulfill({ json: { role: "owner", name: "Two truths", kind: "written", language: "en", to_make: 0, to_publish: saved.length, run: null,
        questions: ["1", "2"].map((id) => ({ id, input: `Synthetic question ${id}?`, answers: 1, in_paper: false, status: done(id) ? "confirmed" : "proposed" })) } });
    });
    await page.goto("/tests/paper/truths/key");
    const main = page.getByRole("main");
    await expect(main.locator("del")).toHaveText("nothing");
    const scan = async () => expect((await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
    await scan();
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/key-${language}.png`, fullPage: true });
    await main.locator("button:has(svg.lucide-check)").click();
    await expect(main.getByRole("heading", { level: 2 })).toHaveText("Synthetic question 2?");
    await main.locator("button:has(svg.lucide-pencil)").click();
    await main.locator("textarea").first().fill("Fixed by a person.");
    await scan();
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await fitsTheScreen(page)).toBe(true);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/key-${language}-phone.png`, fullPage: true });
    await main.locator("button:has(svg.lucide-check)").click();
    await expect.poll(() => saved.length).toBe(2);
    expect(saved[0]).toMatchObject({ question: "1", id: "1-a", revision: 1 });
    expect(saved[1]).toMatchObject({ question: "2", text: "Fixed by a person.", guide: { must: ["Empty of self"], wrong: ["Says that nothing exists"], sources: [] } });
    await expect(main.getByRole("status").first()).toBeVisible();
  });
}

for (const [language, scheme] of [["en", "light"], ["bo", "dark"]] as const) {
  test(`a person confirms a multiple-choice question made of real mistakes (${language}, ${scheme})`, async ({ page }) => {
    await signIn(page);
    await page.addInitScript(([lng, theme]) => { localStorage.setItem("i18nextLng", lng); localStorage.setItem("app-theme", theme); }, [language, scheme]);
    const saved: Array<Record<string, unknown>> = [];
    const item = () => ({ id: "1", input: "What are the two truths?", accepted: [{ tradition: "", text: "Conventional and **ultimate** truth." }], questions: [{
      id: "q", point: "Their names", text: "Which pair is meant?", revision: 1, giveaway: { asked: 12, right: 9, gives_away: true }, status: saved.length ? "confirmed" : "proposed",
      confirmed_by: saved.length ? "pema" : null, confirmed_at: saved.length ? "2026-12-25T09:00:00" : null, choices: [
        { id: "a", text: "Truth and falsehood", correct: false, said: "truth and what is false", answer: "B" }, { id: "b", text: "Conventional and ultimate truth", correct: true, said: null, answer: null },
        { id: "c", text: "Early and late truth", correct: false, said: "an early and a late truth", answer: "C" }] }] });
    await page.route("**/api/platform/papers/truths/choices**", (route) => {
      if (route.request().method() === "PUT") saved.push(route.request().postDataJSON());
      if (route.request().method() === "PUT" || new URL(route.request().url()).pathname.endsWith("/item")) return route.fulfill({ json: item() });
      return route.fulfill({ json: { role: "owner", name: "Two truths", kind: "written", language: "en", total: 1, confirmed: saved.length, to_make: 0, stay_open: 0, no_key: 0, to_check: 0, given_away: 1,
        ready: 0, paper: null, to_publish: false, run: null, questions: [{ id: "1", input: "What are the two truths?", choices: 1, status: saved.length ? "confirmed" : "proposed" }] } });
    });
    await page.goto("/tests/paper/truths/choices");
    const main = page.getByRole("main");
    await expect(main.locator("q")).toHaveCount(2);
    expect((await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/choices-${language}.png`, fullPage: true });
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await fitsTheScreen(page)).toBe(true);
    await main.locator("textarea").nth(1).fill("Truth and lies");
    await main.locator("button[type=submit]").click();
    await expect.poll(() => saved.length).toBe(1);
    expect(saved[0]).toMatchObject({ id: "q", revision: 1, choices: [{ id: "a", text: "Truth and lies" }, { id: "b" }, { id: "c" }] });
    await expect(main.getByText("pema")).toBeVisible();
  });
}

for (const [language, scheme] of [["en", "light"], ["bo", "dark"]] as const) {
  test(`the owner sees how well an AI judge agrees with people before using it (${language}, ${scheme})`, async ({ page }) => {
    await signIn(page);
    await page.addInitScript(([lng, theme]) => { localStorage.setItem("i18nextLng", lng); localStorage.setItem("app-theme", theme); }, [language, scheme]);
    const used: unknown[] = [];
    const paper = { ...paperFixture({ id: "truths", name: "Two truths", owned: true, question_count: 12, answered_count: 12, has_key: true }), questions: [], versions: [], tests: [] };
    const verdicts = { correct: 0.5, partly: 0.25, wrong: 0.25 };
    const state = () => ({ to_grade_first: 0, has_help: true, has_key: true, run: null, judge: {
      model_id: "x/judge", name: "Synthetic Judge", with_key: false, stale: false, can_use: !used.length, used: Boolean(used.length), used_at: null, trial_left: 0, left: 4, own_answers: false,
      between_people: { pairs: 10, same: 9 }, results: used.length ? { questions: 12, not_compared: [], graded_by: "ai", ais: [{ name: "One", score: 81.5, verdicts, equal_to_first: false }] } : null,
      agreement: { answers: 20, same: 16, milder: 3, stricter: 1, false_correct: 2, people_differ: 1, score_difference: 7.5, differences: [
        { question: "1", input: "What are the two truths?", answer: "A", text: "Truth and lies.", people: "wrong", people_score: 10, judge: "correct", judge_score: 90, reason: "It names two." }] } } });
    await page.route(/\/api\/platform\/papers\/truths(\/|\?|$)/, (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith("/judge/use")) used.push(route.request().postDataJSON());
      if (path.includes("/judge")) return route.fulfill({ json: state() });
      if (path.endsWith("/papers/truths")) return route.fulfill({ json: paper });
      return route.fulfill({ status: 404, json: { detail: "Synthetic: not in this test." } });
    });
    await page.goto("/tests/paper/truths");
    const section = page.locator("section[aria-labelledby=paper-judge]");
    await expect(section.getByText("80%")).toBeVisible();
    await section.locator("summary").click();
    await expect(section.getByText("It names two.")).toBeVisible();
    expect((await new AxeBuilder({ page }).include("section[aria-labelledby=paper-judge]").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
    if (process.env.SHOTS) await section.screenshot({ path: `${process.env.SHOTS}/judge-${language}.png` });
    await section.getByRole("button").first().click();
    await expect.poll(() => used).toEqual([{ same: 16, answers: 20 }]);
    await expect(section.getByText("Synthetic Judge")).toHaveCount(2);
    if (process.env.SHOTS) await section.screenshot({ path: `${process.env.SHOTS}/judge-used-${language}.png` });
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await fitsTheScreen(page)).toBe(true);
  });
}

test("a visitor reads the gaps and offers help, on any screen", async ({ page }) => {
  const gap = {
    reference: "GAP-E2E23456", title: "Synthetic gap title", description: "A synthetic description of what most AIs get wrong.",
    task: "knowledge", language: "English", tradition: null, status: "confirmed", filled_by: null, links: [], note: null,
    test_id: null, retest_id: null, source: "reports", report_count: null, translations: {}, updated_at: "2026-12-24T09:00:00",
  };
  let sent: Record<string, unknown> | null = null;
  await page.route("**/api/platform/gaps", route => route.fulfill({ json: { items: [gap], counts: { retested: 0, writing: 0, confirmed: 1 }, total: 1 } }));
  await page.route("**/api/platform/gaps/GAP-E2E23456/offers", async route => {
    sent = route.request().postDataJSON();
    await route.fulfill({ status: 201, json: { reference: "O-E2E23456", gap: gap.reference } });
  });
  await page.goto("/");
  const band = page.getByRole("region", { name: "Improve AI together" });
  await band.getByRole("link", { name: "See what AI gets wrong" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "To improve AI, measure it first." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Synthetic gap title" })).toBeVisible();
  const scan = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(scan.violations).toEqual([]);
  await page.getByRole("button", { name: "I can help with this" }).click();
  await page.getByLabel(/How can you help/).fill("A synthetic offer.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Reference: O-E2E23456.")).toBeVisible();
  expect(sent).toMatchObject({ message: "A synthetic offer.", keep_contact: false });
});
