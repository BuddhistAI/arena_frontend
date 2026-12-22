import { DISCUSSIONS_URL, GITHUB_URL } from "./about/aboutStyles";

// Where each address belongs in the top menu and in the Evaluations tab row
// (design: docs/designs/2026-12-20-first-principles-navigation.md, Header),
// and the old addresses that now open another page ("Old addresses").

export type MenuItem = "home" | "find" | "evaluations" | "tests" | "whatWorks";
export type EvaluationTab = "browse" | "grade" | "create" | "help";

export const MENU: { id: MenuItem; path: string; label: string }[] = [
  { id: "home", path: "/", label: "site.menu.home" },
  { id: "find", path: "/find", label: "site.menu.find" },
  { id: "evaluations", path: "/evaluations", label: "site.menu.evaluations" },
  { id: "tests", path: "/tests", label: "site.menu.tests" },
  { id: "whatWorks", path: "/what-works", label: "site.menu.whatWorks" },
];

export const EVALUATION_TABS: { id: EvaluationTab; path: string; label: string }[] = [
  { id: "browse", path: "/evaluations", label: "site.tabs.browse" },
  { id: "grade", path: "/evaluate", label: "site.tabs.grade" },
  { id: "create", path: "/studio", label: "site.tabs.create" },
  { id: "help", path: "/evaluations/help", label: "site.tabs.help" },
];

/** Studio pages that belong to the administrators, not to Evaluations. */
export const ADMIN_ACTIONS = ["users", "funding", "names", "inbox"];

const studioAction = (search: string) => new URLSearchParams(search).get("action") ?? "";

/** The menu item to mark as the current page, if any. */
export function activeMenuItem(pathname: string, search = ""): MenuItem | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return "home";
  if (path === "/find") return "find";
  if (path === "/tests" || path.startsWith("/tests/")) return "tests";
  if (path === "/what-works") return "whatWorks";
  if (path === "/studio") return ADMIN_ACTIONS.includes(studioAction(search)) ? null : "evaluations";
  if (
    path === "/evaluations" || path.startsWith("/evaluations/") ||
    path === "/leaderboards" || path.startsWith("/leaderboards/") ||
    path === "/evaluate" || path === "/arena" || path === "/benchmark_eval" ||
    path.startsWith("/leaderboard/") || path.startsWith("/submit/")
  ) return "evaluations";
  return null;
}

/** The tab of the Evaluations row to mark, or null when the page has no row. */
export function activeEvaluationTab(pathname: string, search = ""): EvaluationTab | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/evaluations" || path === "/leaderboards") return "browse";
  if (path === "/evaluate") return "grade";
  if (path === "/evaluations/help") return "help";
  if (path === "/studio") return ADMIN_ACTIONS.includes(studioAction(search)) ? null : "create";
  return null;
}

/** Find AI's address parameters: an old link to `/` that carried them goes to /find. */
const FIND_PARAMS = ["task", "q", "method", "input_language", "output_language", "from", "to", "tag", "tags", "page", "prefer"];
/** The old grading page at /benchmarks read these; a link with one of them
 * goes to /evaluate. Other keys (the catalog's kind, q and lineage, or a
 * tracking key such as fbclid or utm_source) open Tests, the page that
 * /benchmarks became (design: docs/designs/2026-12-21-tests-page.md). */
const OLD_GRADING_PARAMS = [
  "evaluation", "method", "task", "input_language", "output_language", "from", "to",
  "tag", "tags", "page", "card", "card_method", "card_tab", "tab", "run_id",
];
/** The Resources parameters that a What works link can carry. */
const WHAT_WORKS_TYPES = ["workflows", "guides"];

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
  "/directory", "/about", "/partners",
];

export { DISCUSSIONS_URL, GITHUB_URL };

export interface FooterLinkItem {
  label: string;
  to: string;
  external?: boolean;
}

/** About, Partners and the other pages of the footer (and of the phone menu). */
export const FOOTER_LINKS: FooterLinkItem[] = [
  { label: "site.footer.about", to: "/about" },
  { label: "site.footer.partners", to: "/partners" },
  { label: "site.footer.support", to: "/support" },
  { label: "site.footer.docs", to: "/docs" },
  { label: "site.footer.resources", to: "/resources" },
  { label: "site.footer.github", to: GITHUB_URL, external: true },
  { label: "site.footer.discussions", to: DISCUSSIONS_URL, external: true },
];
