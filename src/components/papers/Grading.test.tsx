import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { papersApi } from "../../api/papers";
import { paperFixture } from "../../test/platformFixtures";
import type { GradeNote, PaperDetail, PaperGrades } from "../../types/papers";
import { Drafts } from "./Drafts";
import { notesCsv } from "./gradeTable";
import { Grading } from "./Grading";

vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, currentUser: { id: "me" } }) }));

const paper = { ...paperFixture({ id: "p", kind: "written", owned: true, question_count: 2 }), questions: [], tests: [] } as PaperDetail;
const GRADES: PaperGrades = { role: "owner", name: "P", kind: "written", language: "en", experts: [{ user_id: "auth0|p", username: "pema" }], questions: [
  { id: "1", input: "What is emptiness?", answers: 4, status: "open", graded_by: 2, differ: true }, { id: "2", input: "Who?", answers: 4, status: "open", graded_by: 0, differ: false }] };
const NOTE: GradeNote = { question: "1", input: "What is emptiness?", answer: "A", text: "Nothing exists.", person: "pema", score: 20, verdict: "wrong", note: "=1+1",
  marks: [{ start: 0, end: 7, quote: "Nothing", note: "This is nihilism." }] };
const show = (element = <Grading paper={paper} />) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter>{element}</MemoryRouter></QueryClientProvider>,
);

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(papersApi, "grades").mockResolvedValue(GRADES);
  vi.spyOn(papersApi, "gradeNotes").mockResolvedValue([NOTE]);
  vi.spyOn(papersApi, "gradeResults").mockResolvedValue({ left: 1, questions: 0, ais: [], not_compared: [], graded_by: "people" });
});

describe("Grading, for the owner", () => {
  it("shows how far people are, and every note with its words", async () => {
    const user = userEvent.setup();
    show();
    expect(await screen.findByText("1 of 2 questions graded")).toBeVisible();
    expect(screen.getByText("People gave different verdicts on 1 question.")).toBeVisible();
    expect(screen.getByRole("link", { name: "Go on" })).toHaveAttribute("href", "/tests/paper/p/grade");
    expect(await screen.findByText("Grade 1 more question to see the AIs' names and scores.")).toBeVisible();
    await user.click(await screen.findByText("What is emptiness?"));
    expect(screen.getByText("Answer A · Wrong · 20/100 · pema")).toBeVisible();
    expect(screen.getByText("This is nihilism.")).toBeVisible();
  });

  it("downloads one row for each note, safe to open in a spreadsheet", () => {
    const rows = notesCsv([NOTE]).split("\r\n");
    expect(rows).toHaveLength(3);
    expect(rows[1]).toBe('"What is emptiness?","A","Nothing exists.","pema","wrong","20","","\'=1+1"');
    expect(rows[2]).toContain('"Nothing","This is nihilism."');
  });

  it("says that people graded, and when a difference can be chance", async () => {
    const verdicts = { correct: 0.5, partly: 0.25, wrong: 0.25 };
    vi.mocked(papersApi.gradeResults).mockResolvedValue({ left: 0, questions: 10, not_compared: ["Third"], graded_by: "people",
      ais: [{ name: "One", score: 81.5, verdicts, equal_to_first: false }, { name: "Two", score: 80, verdicts, equal_to_first: true }] });
    show();
    expect(await screen.findByText("Graded by people, on 10 questions.")).toBeVisible();
    expect(screen.getByText("81.5 of 100")).toBeVisible();
    expect(screen.getAllByText("Correct 50% · Partly correct 25% · Wrong 25%")).toHaveLength(2);
    expect(screen.getAllByText("Equal to the first: the difference can be chance.")).toHaveLength(1);
  });

  it("invites and removes an expert", async () => {
    const user = userEvent.setup();
    const add = vi.spyOn(papersApi, "addGrader").mockResolvedValue(GRADES);
    const remove = vi.spyOn(papersApi, "removeGrader").mockResolvedValue(GRADES);
    show();
    expect(await screen.findByText(/never the correct answers/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Remove pema" }));
    expect(remove).toHaveBeenCalledWith("p", "auth0|p");
    await user.type(screen.getByRole("textbox", { name: "Username or email" }), "tashi");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(add).toHaveBeenCalledWith("p", "tashi");
  });

  it("is not there before an AI has answered", async () => {
    vi.mocked(papersApi.grades).mockResolvedValue({ ...GRADES, questions: [{ id: "1", input: "Q", answers: 0, status: "open" }] });
    const { container } = show();
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("calls what the AIs write answers, and starts with four AIs", async () => {
    const user = userEvent.setup();
    vi.spyOn(papersApi, "drafts").mockResolvedValue({ run: null, total: 0, ready: 0, failed: 0, again: 0, again_usd: 0, files: [] });
    vi.spyOn(papersApi, "draftOptions").mockResolvedValue({ payer: "platform", max_models: 6, files: { practice: 0, all: 2 },
      models: ["a", "b", "c", "d", "e"].map((id) => ({ id, name: `AI ${id}`, first: true, most_usd: { practice: 0, all: 0.01 } })) });
    show(<Drafts paper={paper} />);
    expect(await screen.findByRole("heading", { name: "Answers by AIs" })).toBeVisible();
    await user.click(await screen.findByRole("button", { name: "Choose AIs" }));
    expect(await screen.findByText("Questions: 2 · AIs: 4 · Answers: 8")).toBeVisible();
    expect(screen.getByText(/receive the questions, never the correct answers/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Get the answers" })).toBeEnabled();
  });
});
