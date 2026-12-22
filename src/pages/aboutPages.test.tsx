import "../i18n";
import { MemoryRouter } from "react-router-dom";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import About from "./About";
import Partners from "./Partners";
import TestSets from "./TestSets";
import { EXAM_PAPERS, LINEAGES, PARTNERS, TEST_SETS } from "../data/testSets";
import { STUDIO_SETS } from "../data/testSets/sections";
import { taskGuide } from "../components/studio/taskGuide";
import { platformLanguageName } from "../components/platform/platformUtils";

// The Exam papers for AI page shows the team's buttons to administrators only.
const role = vi.hoisted(() => ({ value: "user" }));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock("../hooks/useUsers", () => ({ useCurrentUser: () => ({ data: { data: { role: role.value } } }) }));
afterEach(() => { role.value = "user"; });

const page = (children: ReactNode, route = "/") =>
  render(<MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>);

describe("About page", () => {
  it("leads with the mission and links to the two doors", () => {
    page(<About />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Make AIs more reliable for Buddhism/);
    expect(screen.getAllByRole("link", { name: "Best AI for your work" })[0]).toHaveAttribute("href", "/find");
    expect(screen.getByRole("link", { name: "For monasteries and scholars" })).toHaveAttribute("href", "#examiners");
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
  const section = (name: string | RegExp) => screen.getByRole("heading", { level: 2, name }).closest("section")!;
  const papers = () => within(screen.getByRole("list", { name: "Question papers" })).getAllByRole("listitem");

  it("has two kinds of paper, question papers first, and each test set once with its stage", () => {
    page(<TestSets />, "/tests");
    expect(screen.getByRole("heading", { level: 1, name: "Exam papers for AI" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent).slice(0, 3))
      .toEqual(["Question papers", "With answer key Benchmark", "Create an exam paper. What do you have?"]);
    for (const set of TEST_SETS) expect(screen.getAllByRole("heading", { level: 4, name: set.name })).toHaveLength(1);
    // The parts of With answer key follow the kind of work.
    const withKey = within(section(/^With answer key/));
    expect(withKey.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent!.replace(/\d.*/, "")))
      .toEqual(["Knowledge", "Translation", "Transcription", "Other tasks"]);
    // Speech to text has no task ID yet; its title puts it with transcription.
    const transcription = within(withKey.getByRole("heading", { level: 3, name: /^Transcription/ }).parentElement!);
    expect(transcription.getByRole("heading", { name: "Tibetan speech-to-text benchmark" })).toBeInTheDocument();
    // Collections of Tibetan exams have no checked answer key.
    for (const set of TEST_SETS.filter((item) => item.kind === "exam-papers" && item.traditions.includes("Tibetan")))
      expect(within(section("Question papers")).getByRole("heading", { level: 4, name: set.name })).toBeInTheDocument();
    // The stage is the knowledge base's own word, not a guess.
    const nakTham = screen.getByRole("heading", { name: /Nak Tham/ }).closest("li")!;
    expect(within(nakTham).getByText("In BuddhistBench")).toBeInTheDocument();
  });

  it("starts a test from an open set, and never from a paper that is not public", () => {
    page(<TestSets />, "/tests");
    const links = screen.getAllByRole("link", { name: "Test AIs with this paper" });
    // Each set named in the table is still in the catalog, with an open license.
    expect(links).toHaveLength(Object.keys(STUDIO_SETS).length);
    for (const link of links) {
      const params = new URL(link.getAttribute("href")!, "https://example.org").searchParams;
      expect(params.get("access")).toBe("team");
      expect(TEST_SETS.find((set) => set.name === params.get("name"))!.access).toMatch(/^open/);
    }
    for (const { task, method, input, output } of Object.values(STUDIO_SETS)) {
      expect(platformLanguageName(input), input).not.toBe(input);
      expect(output).toBe("same");
      expect(taskGuide(task).key).toBe(task);
      expect(taskGuide(task).unavailable).not.toContain(method);
    }
    for (const paper of papers()) expect(within(paper).queryByRole("link", { name: /Test AI/ })).not.toBeInTheDocument();
  });

  it("offers two ways to create a paper, open to the team only at first", () => {
    page(<TestSets />, "/tests");
    const create = within(section("Create an exam paper. What do you have?"));
    const studio = create.getAllByRole("link").map((link) => link.getAttribute("href")!).filter((href) => href.startsWith("/studio"));
    expect(studio.map((href) => Object.fromEntries(new URL(href, "https://example.org").searchParams))).toEqual([
      { action: "create", task: "question_answer", method: "human", access: "team" },
      { action: "create", task: "question_answer", method: "ai", access: "team", reference_mode: "reference" },
      { action: "create", task: "translation", method: "ai", access: "team", reference_mode: "reference" },
      { action: "create", task: "question_answer", method: "script", access: "team" },
      { action: "create", task: "ocr", method: "script", access: "team" },
      { action: "create", task: "transcription", method: "script", access: "team" },
    ]);
    // Studio knows each task and can grade it this way.
    for (const href of studio) {
      const params = new URL(href, "https://example.org").searchParams;
      const guide = taskGuide(params.get("task")!);
      expect(guide.key).toBe(params.get("task"));
      expect(guide.unavailable).not.toContain(params.get("method"));
    }
  });

  it.each([
    ["/tests#create", "create"], ["/tests#translation-tests", "translation-tests"], ["/tests#exam-papers", "exam-papers"],
    ["/tests?kind=exam-papers", "exam-papers"],
  ])("opens %s at its part of the page", (route, id) => {
    const seen: string[] = [];
    const scroll = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function scrollIntoView() { seen.push(this.id); };
    page(<TestSets />, route);
    Element.prototype.scrollIntoView = scroll;
    expect(seen).toEqual([id]);
  });

  it("shows step 1 of three, and leads to step 2 at the end", () => {
    page(<TestSets />, "/tests");
    const steps = within(screen.getAllByRole("navigation", { name: "The three steps" })[0]);
    expect(steps.getByText("Exam papers for AI")).toHaveAttribute("aria-current", "step");
    expect(steps.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/evaluations", "/find"]);
    expect(within(screen.getByRole("region", { name: "Next: step 2, Test AIs" })).getByRole("link", { name: "Test AIs" })).toHaveAttribute("href", "/evaluations");
  });

  it("shows one card per paper, more on request, and the papers of a lineage from its collection card", async () => {
    const user = userEvent.setup();
    page(<TestSets />, "/tests");
    expect(papers()).toHaveLength(6);
    await user.click(screen.getByRole("button", { name: "Show more papers" }));
    expect(papers()).toHaveLength(18);
    const { lineage, count } = LINEAGES[LINEAGES.length - 1];
    const collection = TEST_SETS.find((set) => set.kind === "exam-papers" && set.detail?.startsWith(lineage))!;
    await user.click(within(screen.getByRole("heading", { name: collection.name }).closest("li")!).getByRole("button", { name: "Show these papers" }));
    expect(papers()).toHaveLength(Math.min(count, 6));
    expect(screen.getByRole("button", { name: new RegExp(`^${lineage}`), pressed: true })).toBeInTheDocument();
  });

  it("finds papers by ID or Tibetan title, shows every match, and says when nothing matches", async () => {
    const user = userEvent.setup();
    page(<TestSets />, "/tests");
    const search = screen.getByRole("searchbox", { name: "Search exam papers" });
    await user.type(search, "BB-001");
    expect(papers()).toHaveLength(1);
    await user.clear(search);
    await user.type(search, "Kagyu");
    expect(papers()).toHaveLength(EXAM_PAPERS.filter((paper) => paper.lineage === "Kagyu").length);
    await user.clear(search);
    await user.type(search, "zzzz-no-such-test");
    expect(screen.getByText("No exam paper matches your search.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(papers()).toHaveLength(6);
  });

  it("gives only the team the Test AI buttons, with assigned reviewers only, and none on a paper with a note", () => {
    page(<TestSets />, "/tests");
    expect(screen.queryByRole("link", { name: "Test AI, graded by people" })).not.toBeInTheDocument();
    cleanup();
    role.value = "admin";
    page(<TestSets />, "/tests");
    const first = EXAM_PAPERS[0];
    const people = new URL(screen.getAllByRole("link", { name: "Test AI, graded by people" })[0].getAttribute("href")!, "https://example.org");
    expect(Object.fromEntries(people.searchParams)).toMatchObject({ action: "create", task: "question_answer", method: "human", access: "team", reference_mode: "blind", name: `Exam paper ${first.id}: ${first.subject}` });
    const ai = new URL(screen.getAllByRole("link", { name: "Test AI, graded by an AI" })[0].getAttribute("href")!, "https://example.org");
    expect(ai.searchParams.get("access")).toBe("team");
    expect(ai.searchParams.get("rubric")).toMatch(/^You are an examiner/);
    expect(screen.getAllByRole("link", { name: "Test AI, graded by people" })).toHaveLength(EXAM_PAPERS.slice(0, 6).filter((paper) => !paper.note).length);
    // A paper with a note (for example photos not yet sorted) shows the note to the team, and no buttons.
    cleanup();
    const noted = EXAM_PAPERS.find((paper) => paper.note)!;
    page(<TestSets />, `/tests?q=${noted.id}`);
    expect(papers()).toHaveLength(1);
    expect(within(papers()[0]).getByText(noted.note!)).toBeInTheDocument();
    expect(within(papers()[0]).queryByRole("link", { name: /^Test AI/ })).not.toBeInTheDocument();
  });
});
