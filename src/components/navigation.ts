import { FileText, FlaskConical, TrendingUp, Trophy, type LucideIcon } from "lucide-react";
import { kindOfTask } from "./papers/kinds";
import { DISCUSSIONS_URL, GITHUB_URL } from "./about/aboutStyles";

// Where each address belongs in the top menu and in the tab row of Test AIs (once called Evaluations)
// (designs: docs/designs/2026-12-20-first-principles-navigation.md, Header, and
// docs/designs/2026-12-22-three-steps.md, Menu; old Studio links:
// docs/designs/2026-12-22-papers-and-tests.md, 5),
// and the old addresses that now open another page ("Old addresses").

export type MenuItem = "find" | "evaluations" | "tests" | "improve";
/** The three steps of BuddhistAI: an exam paper, a test with it, the results. */
export type StepNumber = 1 | 2 | 3;

/** One icon for each page of the menu, always beside its name. */
export const MENU_ICONS: Record<MenuItem, LucideIcon> = { find: Trophy, evaluations: FlaskConical, tests: FileText, improve: TrendingUp };

export const STEPS: { number: StepNumber; id: MenuItem; path: string; label: string }[] = [
  { number: 1, id: "tests", path: "/tests", label: "site.menu.tests" },
  { number: 2, id: "evaluations", path: "/evaluations", label: "site.menu.evaluations" },
  { number: 3, id: "find", path: "/find", label: "site.menu.find" },
];

export type EvaluationTab = "browse" | "grade" | "create" | "help";
/** "submit" shows the row of tabs with none marked: builders send answers there, they do not grade. */
export type EvaluationPlace = EvaluationTab | "submit";

/** The logo is the way to Home. The hint is one line under the name in the phone menu. */
export const MENU: { id: MenuItem; icon: LucideIcon; path: string; label: string; hint: string }[] = [
  { id: "find", icon: MENU_ICONS.find, path: "/find", label: "site.menu.find", hint: "site.menuHint.find" },
  { id: "evaluations", icon: MENU_ICONS.evaluations, path: "/evaluations", label: "site.menu.evaluations", hint: "site.menuHint.evaluations" },
  { id: "tests", icon: MENU_ICONS.tests, path: "/tests", label: "site.menu.tests", hint: "site.menuHint.tests" },
  { id: "improve", icon: MENU_ICONS.improve, path: "/improve", label: "gaps.menu", hint: "site.menuHint.improve" },
];

export const EVALUATION_TABS: { id: EvaluationTab; path: string; label: string }[] = [
  { id: "browse", path: "/evaluations", label: "site.tabs.browse" },
  { id: "grade", path: "/evaluate", label: "site.tabs.grade" },
  { id: "create", path: "/studio", label: "site.tabs.create" },
  { id: "help", path: "/evaluations/help", label: "site.tabs.help" },
];

/** Studio pages that belong to the administrators, not to Test AIs. */
export const ADMIN_ACTIONS = ["users", "funding", "names", "inbox"];

const studioAction = (search: string) => new URLSearchParams(search).get("action") ?? "";

/** The menu item to mark as the current page, if any. */
export function activeMenuItem(pathname: string, search = ""): MenuItem | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/find") return "find";
  if (path === "/tests" || path.startsWith("/tests/")) return "tests";
  if (path === "/improve") return "improve";
  if (path === "/studio") return ADMIN_ACTIONS.includes(studioAction(search)) ? null : "evaluations";
  if (
    path === "/evaluations" || path.startsWith("/evaluations/") ||
    path === "/leaderboards" || path.startsWith("/leaderboards/") ||
    path === "/evaluate" || path === "/arena" || path === "/benchmark_eval" ||
    path.startsWith("/leaderboard/") || path.startsWith("/submit/")
  ) return "evaluations";
  return null;
}

/** The tab of the Test AIs row to mark, or null when the page has no row.
 * The first page of Test AIs has none: its cards and links do the same work. */
export function activeEvaluationTab(pathname: string, search = ""): EvaluationPlace | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/evaluations" || path === "/leaderboards") return new URLSearchParams(search).get("evaluation") ? "browse" : null;
  if (path === "/evaluate") return new URLSearchParams(search).get("method") === "script" ? "submit" : "grade";
  if (path === "/evaluations/help") return "help";
  if (path === "/studio") return ADMIN_ACTIONS.includes(studioAction(search)) ? null : "create";
  return null;
}

/** The address parameters of Best AI for your work: an old link to `/` that carried them goes to /find. */
const FIND_PARAMS = ["task", "q", "method", "input_language", "output_language", "from", "to", "tag", "tags", "page", "prefer"];
/** The old grading page at /benchmarks read these; a link with one of them
 * goes to /evaluate. Other keys (the catalog's kind, q and lineage, or a
 * tracking key such as fbclid or utm_source) open Exam papers for AI, the page that
 * /benchmarks became (design: docs/designs/2026-12-21-tests-page.md). */
const OLD_GRADING_PARAMS = [
  "evaluation", "method", "task", "input_language", "output_language", "from", "to",
  "tag", "tags", "page", "card", "card_method", "card_tab", "tab", "run_id",
];
/** The Resources parameters that a What works link can carry. */
const WHAT_WORKS_TYPES = ["workflows", "guides"];

/** The old form made a paper and its test in one. A link that names a paper
 * starts a test with it; one that says what the questions are opens Create a
 * paper; any other opens Start a test. */
function createRedirect(params: URLSearchParams): string {
  const paper = params.get("paper");
  if (paper) return `/evaluations/new?${new URLSearchParams({ paper })}`;
  const task = params.get("task");
  if (!task && !params.get("name") && params.get("new_task") !== "1") return "/evaluations/new";
  const kind = task === "question_answer" && params.get("method") === "script" ? "letters"
    : task ? kindOfTask(task) : params.get("new_task") === "1" ? "other" : null;
  const output = params.get("output_language");
  const known = Object.entries({
    kind, task: kind === "other" ? task : null, name: params.get("name"), input_language: params.get("input_language"),
    output_language: output === "same" ? null : output,
  }).filter((entry): entry is [string, string] => Boolean(entry[1]));
  return `/tests/new?${new URLSearchParams(known)}`;
}

/**
 * Where an old address goes now, with its query kept, or null when it stays.
 * One rule for each row of "Old addresses" in the design.
 */
export function redirectFor(pathname: string, search: string): string | null {
  const params = new URLSearchParams(search);
  const query = params.size ? `?${params}` : "";
  const keys = [...params.keys()];
  if (pathname === "/" && keys.some((key) => FIND_PARAMS.includes(key))) return `/find${query}`;
  if (pathname === "/benchmarks" && keys.some((key) => OLD_GRADING_PARAMS.includes(key))) return `/evaluate${query}`;
  if (pathname === "/benchmarks" || pathname === "/resources/test-sets") return `/tests${query}`;
  if (pathname === "/resources" && WHAT_WORKS_TYPES.includes(params.get("type") ?? "")) return `/what-works${query}`;
  if (pathname === "/studio" && params.get("action") === "create" && params.get("source") !== "skill") return createRedirect(params);
  if (pathname === "/gaps") return `/improve${query}`;
  if (pathname === "/directory") return `/resources${query}`;
  return null;
}

/** Old `#/…` links of the design preview, opened on `/`. */
export function hashRedirect(hash: string): string | null {
  if (!hash.startsWith("#/")) return null;
  const [path, query] = hash.slice(1).split("?");
  const aliases: Record<string, string> = { "/benchmarks": "/evaluate", "/directory": "/resources" };
  const destination = aliases[path] || path;
  const known = ["/find", "/evaluate", "/evaluations", "/leaderboards", "/studio", "/resources", "/support", "/docs", "/arena", "/what-works", "/report"];
  return known.includes(destination) ? destination + (query ? `?${query}` : "") : null;
}

/** Pages that open without waiting for sign-in to load. */
export const PUBLIC_PAGES = [
  "/", "/find", "/evaluations", "/evaluations/help", "/evaluate", "/leaderboards", "/report",
  "/tests", "/benchmarks", "/what-works", "/resources", "/resources/test-sets", "/support", "/docs",
  "/directory", "/about", "/partners", "/improve", "/tests/new", "/evaluations/new",
];
export const isPublicPage = (pathname: string) => PUBLIC_PAGES.includes(pathname) || pathname.startsWith("/tests/paper/");

export { DISCUSSIONS_URL, GITHUB_URL };

export interface FooterLinkItem {
  label: string;
  to: string;
  external?: boolean;
}

/** About, Partners and the other pages of the footer (and of the phone menu). */
export const FOOTER_LINKS: FooterLinkItem[] = [
  { label: "site.menu.whatWorks", to: "/what-works" },
  { label: "site.footer.about", to: "/about" },
  { label: "site.footer.partners", to: "/partners" },
  { label: "site.footer.support", to: "/support" },
  { label: "site.footer.docs", to: "/docs" },
  { label: "site.footer.resources", to: "/resources" },
  { label: "site.footer.github", to: GITHUB_URL, external: true },
  { label: "site.footer.discussions", to: DISCUSSIONS_URL, external: true },
];
