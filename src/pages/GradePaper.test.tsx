import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ArenaRequestError } from "../api/arenaRequest";
import { papersApi } from "../api/papers";
import type { GradeItem, GradesSave, PaperGrades } from "../types/papers";
import GradePaper from "./GradePaper";

vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, isLoading: false, currentUser: { id: "me" } }) }));

const question = (id: string, status: "open" | "done" = "open", answers = 2) => ({ id, input: `Question ${id}?`, answers, status });
const GRADES: PaperGrades = { role: "expert", name: "Two truths", kind: "written", language: "en", questions: [question("1"), question("2"), question("3", "open", 0)] };
const item = (id: string): GradeItem => ({ id, input: `Question ${id}?`, answers: [
  { id: `${id}-a`, label: "A", text: "𝐀ll things are empty.", grade: null },
  { id: `${id}-b`, label: "B", text: "Second answer.", grade: { score: 40, verdict: "wrong", note: "", revision: 3, marks: [{ start: 0, end: 6, quote: "Second", note: "Why second?" }] } }] });

const show = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={["/tests/paper/p/grade"]}><Routes><Route path="/tests/paper/:id/grade" element={<GradePaper />} /></Routes></MemoryRouter>
  </QueryClientProvider>,
);
const answer = async (letter: string) => within(await screen.findByRole("region", { name: `Answer ${letter}` }));

/** Selects words of an answer, as a mouse does. */
function select(region: HTMLElement, from: number, to: number) {
  const text = region.querySelector("[data-offset]")!.firstChild!;
  const range = document.createRange();
  range.setStart(text, from);
  range.setEnd(text, to);
  range.getBoundingClientRect = () => new DOMRect();
  window.getSelection()!.removeAllRanges();
  window.getSelection()!.addRange(range);
  fireEvent.mouseUp(document);
}

let save: ReturnType<typeof vi.fn<(id: string, body: GradesSave) => Promise<GradeItem>>>;
beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(papersApi, "grades").mockResolvedValue(GRADES);
  vi.spyOn(papersApi, "gradeItem").mockImplementation(async (_, id) => item(id));
  save = vi.fn(async (_: string, body: GradesSave) => ({ ...item(body.question), answers: item(body.question).answers.map((entry) => {
    const sent = body.grades.find((grade) => grade.answer === entry.id);
    return sent ? { ...entry, grade: { ...sent, marks: [], revision: sent.revision + 1 } } : entry;
  }) }));
  vi.spyOn(papersApi, "saveGrades").mockImplementation(save);
});

describe("Grading the answers", () => {
  it("saves verdict, score and a note on selected words, then goes to the next question", async () => {
    const user = userEvent.setup();
    show();
    const first = await answer("A");
    expect(screen.getByText(/sees your grades and notes with your name/)).toBeVisible();
    expect(screen.getByText("Question 1 of 2")).toBeVisible();
    const done = screen.getByRole("button", { name: "Finished" });
    expect(done).toBeDisabled();
    expect(screen.getByText("1 answer still needs a verdict and a score")).toBeVisible();

    // The first letter takes two places in JavaScript and one on the server.
    select(screen.getByRole("region", { name: "Answer A" }), 0, 11);
    const note = await first.findByRole("textbox", { name: "𝐀ll things" });
    expect(note).toHaveFocus();
    await user.type(note, "Empty of what?");
    await user.click(first.getByRole("radio", { name: "Partly correct" }));
    await user.type(first.getByRole("textbox", { name: "Score (0 to 100)" }), "250");
    expect(first.getByRole("textbox", { name: "Score (0 to 100)" })).toHaveValue("100");
    await user.click(done);
    expect(await screen.findByRole("heading", { level: 2, name: "Question 2?" })).toBeVisible();
    // Only what changed is sent.
    expect(save.mock.calls.at(-1)).toEqual(["p", { question: "1", grades: [
      { answer: "1-a", score: 100, verdict: "partly", note: "", revision: expect.any(Number), marks: [{ start: 0, end: 10, note: "Empty of what?" }] }] }]);
  });

  it("saves by itself, with the latest revision", async () => {
    const user = userEvent.setup();
    show();
    const second = await answer("B");
    expect(second.getByDisplayValue("Why second?")).toBeVisible();
    await user.click(second.getByRole("radio", { name: "Correct" }));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(save.mock.calls[0][1].grades[0]).toMatchObject({ answer: "1-b", verdict: "correct", score: 40, revision: 3 });
    await user.click(second.getByRole("button", { name: "Remove the note on “Second”" }));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2), { timeout: 3000 });
    expect(save.mock.calls[1][1].grades[0]).toMatchObject({ marks: [], revision: 4 });
  });

  it("stops when a newer page has saved, and offers to load again", async () => {
    const user = userEvent.setup();
    vi.spyOn(papersApi, "saveGrades").mockRejectedValue(new ArenaRequestError(409, "These grades were changed on another page."));
    show();
    await user.click((await answer("B")).getByRole("radio", { name: "Correct" }));
    await user.click(await screen.findByRole("button", { name: "Load again" }, { timeout: 3000 }));
    await waitFor(() => expect(papersApi.gradeItem).toHaveBeenCalledTimes(2));
  });

  it("says when there is nothing to grade", async () => {
    vi.mocked(papersApi.grades).mockResolvedValue({ ...GRADES, questions: [question("3", "open", 0)] });
    show();
    expect(await screen.findByText("There are no answers to grade yet.")).toBeVisible();
  });
});
