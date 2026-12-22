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

// The AI test papers page shows the team's buttons to administrators only.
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
    expect(screen.getAllByRole("link", { name: "Find AI" })[0]).toHaveAttribute("href", "/find");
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

describe("AI test papers page", () => {
  const sectionOfHeading = (name: string) => within(screen.getByRole("heading", { level: 2, name }).closest("section")!);
  const papers = () => within(screen.getByRole("list", { name: "Papers we hold" })).getAllByRole("listitem");

  it("shows the tests in sections by task, exam papers first, each test set once with its stage", () => {
    page(<TestSets />, "/tests");
    expect(screen.getByRole("heading", { level: 1, name: "AI test papers" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent).slice(0, 5))
      .toEqual(["Exam papers", "Knowledge questions", "Translation tests", "Transcription tests", "Other tasks"]);
    for (const set of TEST_SETS) expect(screen.getAllByRole("heading", { level: 3, name: set.name })).toHaveLength(1);
    const exams = TEST_SETS.filter((set) => set.kind === "exam-papers").length;
    expect(sectionOfHeading("Exam papers").getByText(`${exams} test sets · ${EXAM_PAPERS.length} papers`)).toBeInTheDocument();
    // Speech to text has no task ID yet; its title puts it with transcription.
    expect(sectionOfHeading("Transcription tests").getByRole("heading", { name: "Tibetan speech-to-text benchmark" })).toBeInTheDocument();
    // The stage is the knowledge base's own word, not a guess.
    const nakTham = screen.getByRole("heading", { name: /Nak Tham/ }).closest("li")!;
    expect(within(nakTham).getByText("In BuddhistBench")).toBeInTheDocument();
  });

  it("shows one card per paper, more on request, and the papers of a lineage from its collection card", async () => {
    const user = userEvent.setup();
    page(<TestSets />, "/tests");
    expect(papers()).toHaveLength(12);
    await user.click(screen.getByRole("button", { name: "Show more papers" }));
    expect(papers()).toHaveLength(24);
    const { lineage, count } = LINEAGES[LINEAGES.length - 1];
    const collection = TEST_SETS.find((set) => set.kind === "exam-papers" && set.detail?.startsWith(lineage))!;
    await user.click(within(screen.getByRole("heading", { name: collection.name }).closest("li")!).getByRole("button", { name: "Show these papers" }));
    expect(papers()).toHaveLength(Math.min(count, 12));
    expect(screen.getByRole("button", { name: new RegExp(`^${lineage}`), pressed: true })).toBeInTheDocument();
  });

  it("finds papers by ID or Tibetan title, shows every match, and says when nothing matches", async () => {
    const user = userEvent.setup();
    page(<TestSets />, "/tests");
    const search = screen.getByRole("searchbox", { name: "Search tests" });
    await user.type(search, "BB-001");
    expect(papers()).toHaveLength(1);
    await user.clear(search);
    await user.type(search, "Kagyu");
    expect(papers()).toHaveLength(EXAM_PAPERS.filter((paper) => paper.lineage === "Kagyu").length);
    await user.clear(search);
    await user.type(search, "zzzz-no-such-test");
    expect(screen.getByText("No test matches your search.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(papers()).toHaveLength(12);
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
    expect(screen.getAllByRole("link", { name: "Test AI, graded by people" })).toHaveLength(EXAM_PAPERS.slice(0, 12).filter((paper) => !paper.note).length);
    // A paper with a note (for example photos not yet sorted) shows the note to the team, and no buttons.
    cleanup();
    const noted = EXAM_PAPERS.find((paper) => paper.note)!;
    page(<TestSets />, `/tests?q=${noted.id}`);
    expect(papers()).toHaveLength(1);
    expect(within(papers()[0]).getByText(noted.note!)).toBeInTheDocument();
    expect(within(papers()[0]).queryByRole("link", { name: /^Test AI/ })).not.toBeInTheDocument();
  });
});
