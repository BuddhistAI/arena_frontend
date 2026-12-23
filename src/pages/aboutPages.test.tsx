import "../i18n";
import { MemoryRouter, useLocation } from "react-router-dom";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import About from "./About";
import Partners from "./Partners";
import TestSets from "./TestSets";
import { EXAM_PAPERS, LINEAGES, PARTNERS, TEST_SETS } from "../data/testSets";
import { getFilesLink } from "../data/testSets/sections";
import { papersApi } from "../api/papers";
import { paperFixture } from "../test/platformFixtures";

// The Exam papers for AI page lets only administrators add the questions of an exam.
const role = vi.hoisted(() => ({ value: "user" }));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, isLoading: false, currentUser: { id: "test-user" } }) }));
vi.mock("../hooks/useUsers", () => ({ useCurrentUser: () => ({ data: { data: { role: role.value } } }) }));
afterEach(() => { role.value = "user"; });

const Address = () => { const { pathname, search } = useLocation(); return <output data-testid="address">{pathname}{search}</output>; };
const page = (children: ReactNode, route = "/") => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[route]}>{children}<Address /></MemoryRouter>
  </QueryClientProvider>,
);

describe("About page", () => {
  it("leads with the mission and links to the two doors", () => {
    page(<About />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Make AIs more reliable for Buddhism/);
    expect(screen.getAllByRole("link", { name: "Best AI for your work" })[0]).toHaveAttribute("href", "/find");
    expect(screen.getByRole("link", { name: "For monasteries and scholars" })).toHaveAttribute("href", "/#examiners");
  });

  it("starts closed, and a link to a part opens that part, also a second time", async () => {
    const user = userEvent.setup();
    page(<About />);
    const button = screen.getByText("Become an examiner");
    expect(button).not.toBeVisible();
    await user.click(screen.getByRole("link", { name: "For monasteries and scholars" }));
    expect(button).toBeVisible();
    await user.click(screen.getByRole("heading", { name: "For monasteries and scholars" }));
    expect(button).not.toBeVisible();
    await user.click(screen.getByRole("link", { name: "For monasteries and scholars" }));
    expect(button).toBeVisible();
  });

  it("opens the part that another page links to", () => {
    page(<About />, "/about#read-a-ranking");
    expect(screen.getByText(/^Each ranking has a date/)).toBeVisible();
    expect(screen.getByText("Become an examiner")).not.toBeVisible();
  });
});

describe("Partners page", () => {
  it("lists the partners from the knowledge base, each with its roles", () => {
    page(<Partners />);
    for (const partner of PARTNERS)
      expect(screen.getByRole("heading", { name: partner.name })).toBeInTheDocument();
    expect(screen.queryByText(/OpenPecha/)).not.toBeInTheDocument();
    expect(screen.getAllByText("Funding or compute").length).toBeGreaterThan(0);
  });
});

describe("Exam papers for AI page", () => {
  const rows = (group: string) => within(screen.getByRole("list", { name: group })).getAllByRole("listitem");
  const groups = () => screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)
    .filter((title) => !title!.startsWith("Next:"));
  const ready = TEST_SETS.filter((set) => getFilesLink(set));
  const known = TEST_SETS.filter((set) => !getFilesLink(set));
  const showAll = async (group: string) =>
    userEvent.click(within(screen.getByRole("heading", { level: 2, name: group }).closest("section")!).getByRole("button", { name: /^Show all/ }));

  beforeEach(() => {
    vi.spyOn(papersApi, "list").mockResolvedValue([
      paperFixture({ id: "mine", name: "My refuge questions", owned: true }),
      paperFixture({ id: "shared", name: "Shared letter exam", kind: "letters", access: "public", publisher: "test-maker", has_key: true, grading: { human: false, ai: false, program: false, gemba: false, key_for_judge: false } }),
    ]);
  });

  it("has the way to add questions to an existing test", () => {
    page(<TestSets />, "/tests");
    expect(screen.getByRole("link", { name: "Contribute questions or examples" })).toHaveAttribute("href", "/studio?action=contribute");
  });
  it("is about papers only: what a person can do with each, and one button to create one", async () => {
    page(<TestSets />, "/tests");
    expect(await screen.findByText("My refuge questions")).toBeVisible();
    expect(screen.getByRole("heading", { level: 1, name: "Exam papers for AI" })).toBeInTheDocument();
    expect(groups()).toEqual(["Your exam papers", "Ready to use", "Other exam papers", "Waiting for permission"]);
    expect(screen.getByRole("link", { name: "Create an exam paper" })).toHaveAttribute("href", "/tests/new");
    expect(within(rows("Your exam papers")[0]).getByRole("link", { name: "Test AIs with My refuge questions" })).toHaveAttribute("href", "/studio?action=create&source=skill&paper=mine");
    // Other people cannot start a test with a paper that only a program grades.
    expect(within(rows("Ready to use")[0]).queryByRole("link")).not.toBeInTheDocument();
    expect(within(rows("Ready to use")[0]).getByText("Only its maker can start a test")).toBeVisible();
    // Nothing here grades, chooses AIs or asks for money.
    expect(document.body.textContent).not.toMatch(/AI judge|Human grading|Rule-based|\$/);
  });

  it("shows each known set once, those with open files first, with its facts in place", async () => {
    page(<TestSets />, "/tests");
    await screen.findByText("My refuge questions");
    await showAll("Ready to use");
    await showAll("Other exam papers");
    expect(rows("Ready to use")).toHaveLength(ready.length + 1);
    expect(rows("Other exam papers")).toHaveLength(known.length);
    for (const set of ready) {
      expect(set.access).toMatch(/^open/);
      const link = new URL(screen.getByRole("link", { name: `Get the files of ${set.name}` }).getAttribute("href")!, "https://example.org");
      expect(link.pathname).toBe("/tests/new");
      expect(link.searchParams.get("from")).toBe(set.name);
    }
    const nakTham = rows("Ready to use").find((row) => row.textContent!.includes("Nak Tham"))!;
    expect(within(nakTham).queryByText(/In BuddhistBench/)).not.toBeInTheDocument();
    await userEvent.click(within(nakTham).getByRole("button", { name: /Nak Tham/ }));
    expect(within(nakTham).getByText(/In BuddhistBench/)).toBeVisible();
  });

  it("filters by answer key and explains the word on request", async () => {
    page(<TestSets />, "/tests");
    await screen.findByText("My refuge questions");
    const info = screen.getByRole("button", { name: "More about: Benchmarks (with answer key)" });
    const words = screen.getByText(/A benchmark is an exam paper/);
    expect(words).not.toBeVisible();
    await userEvent.click(info);
    expect(words).toBeVisible();
    await userEvent.keyboard("{Escape}");
    expect(words).not.toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Benchmarks (with answer key)" }));
    expect(groups()).toEqual(["Ready to use", "Other exam papers"]);
    await userEvent.click(screen.getByRole("button", { name: "Questions only" }));
    expect(groups()).toContain("Waiting for permission");
    expect(screen.queryByText("Shared letter exam")).not.toBeInTheDocument();
  });

  it.each([
    ["/tests#translation-tests", "Benchmarks (with answer key)"], ["/tests#exam-papers", "Questions only"], ["/tests?kind=exam-papers", "Questions only"], ["/tests", "All"],
  ])("opens the old address %s with the filter that shows its papers", async (route, filter) => {
    page(<TestSets />, route);
    expect(screen.getByRole("button", { name: filter })).toHaveAttribute("aria-pressed", "true");
  });

  it("sends the old address of its create box to Create a paper", () => {
    page(<TestSets />, "/tests#create");
    expect(screen.getByTestId("address")).toHaveTextContent("/tests/new");
  });

  it("leads to Test AIs at the end", () => {
    page(<TestSets />, "/tests");
    expect(within(screen.getByRole("region", { name: "Next: Test AIs" })).getByRole("link", { name: "Start a test" })).toHaveAttribute("href", "/evaluations/new");
  });

  it("shows five exams, all on request, or those of one lineage", async () => {
    page(<TestSets />, "/tests");
    expect(rows("Waiting for permission")).toHaveLength(5);
    const { lineage, count } = LINEAGES[LINEAGES.length - 1];
    await userEvent.selectOptions(screen.getByRole("combobox"), lineage);
    expect(rows("Waiting for permission")).toHaveLength(Math.min(count, 5));
    await userEvent.selectOptions(screen.getByRole("combobox"), "");
    await showAll("Waiting for permission");
    expect(rows("Waiting for permission")).toHaveLength(EXAM_PAPERS.length);
  });

  it("finds papers by ID or lineage, shows every match, and says when nothing matches", async () => {
    page(<TestSets />, "/tests");
    await screen.findByText("My refuge questions");
    const search = screen.getByRole("searchbox", { name: "Search exam papers" });
    await userEvent.type(search, "BB-001");
    expect(rows("Waiting for permission")).toHaveLength(1);
    await userEvent.clear(search);
    await userEvent.type(search, "Kagyu");
    expect(rows("Waiting for permission")).toHaveLength(EXAM_PAPERS.filter((paper) => paper.lineage === "Kagyu").length);
    await userEvent.clear(search);
    await userEvent.type(search, "zzzz-no-such-test");
    expect(screen.getByText("No exam paper matches.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(rows("Waiting for permission")).toHaveLength(5);
  });

  it("lets only the team add the questions of an exam, and not when a note says why not", async () => {
    const first = EXAM_PAPERS.find((paper) => !paper.note && paper.subject)!;
    const open = async (id: string) => {
      page(<TestSets />, `/tests?q=${id}`);
      await userEvent.click(within(rows("Waiting for permission")[0]).getByRole("button"));
    };
    await open(first.id);
    expect(screen.queryByRole("link", { name: "Add its questions" })).not.toBeInTheDocument();
    cleanup();
    role.value = "admin";
    await open(first.id);
    const link = new URL(screen.getByRole("link", { name: "Add its questions" }).getAttribute("href")!, "https://example.org");
    expect(Object.fromEntries(link.searchParams)).toEqual({ kind: "written", name: `Exam paper ${first.id}: ${first.subject}`, input_language: "bo" });
    cleanup();
    const noted = EXAM_PAPERS.find((paper) => paper.note)!;
    await open(noted.id);
    expect(screen.getByText(noted.note!)).toBeVisible();
    expect(screen.queryByRole("link", { name: "Add its questions" })).not.toBeInTheDocument();
  });
});
