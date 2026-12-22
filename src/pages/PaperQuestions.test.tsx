import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArenaRequestError } from "../api/arenaRequest";
import { examPapersApi, type PaperContent } from "../api/examPapers";
import PaperQuestions from "./PaperQuestions";

const role = vi.hoisted(() => ({ value: "admin" }));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock("../hooks/useUsers", () => ({ useCurrentUser: () => ({ data: { data: { role: role.value } } }) }));

const ID = "BB-089";
const empty: PaperContent = { paper_id: ID, version: 0, questions: [], checked: false, updated_at: null };
const open = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[`/tests/papers/${ID}`]}>
        <Routes><Route path="/tests/papers/:paperId" element={<PaperQuestions />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
const question = (number: number) => screen.getByRole("textbox", { name: `Question ${number}` });
// Made-up text: the questions of real papers are not public.
const PAPER = "དཔེར་བརྗོད།\n\n༡༽ དྲི་བ་དང་པོ།\n༢༽ དྲི་བ་གཉིས་པ།\nསྡེ་ཚན་གསར་པ།\n༣༽ དྲི་བ་གསུམ་པ།\n\nའདི་ནི་དཔེ་མཚོན་ཙམ་ཡིན་པས་དྲི་བ་དངོས་མ་རེད། ཞིབ་འཇུག་གི་ཆེད་དུ་བཟོས་པའི་ཚིག་ཕྲེང་ཞིག་རེད།";

beforeEach(() => {
  role.value = "admin";
  vi.spyOn(examPapersApi, "read").mockResolvedValue(empty);
});
afterEach(() => vi.restoreAllMocks());

async function paste(user: ReturnType<typeof userEvent.setup>, text = PAPER) {
  const box = await screen.findByRole("textbox", { name: "Paste the typed paper" });
  await user.click(box);
  await user.paste(text);
  await user.click(screen.getByRole("button", { name: "Find the questions" }));
}

describe("the questions of one exam paper", () => {
  it("is for the team only and asks nothing of the server for others", () => {
    role.value = "user";
    open();
    expect(screen.getByText("Only the BuddhistAI team can open this page.")).toBeInTheDocument();
    expect(examPapersApi.read).not.toHaveBeenCalled();
  });

  it("finds the questions, moves a title to its section, shows the lines left out, and saves", async () => {
    const save = vi.spyOn(examPapersApi, "save").mockImplementation(async (id, data) => ({ paper_id: id, version: 1, questions: data.questions, checked: data.checked, updated_at: "2026-12-22T00:00:00Z" }));
    const user = userEvent.setup();
    open();
    await paste(user);
    expect(screen.getByRole("heading", { name: "3 questions" })).toBeInTheDocument();
    expect(question(1)).toHaveValue("དྲི་བ་དང་པོ།");
    expect(screen.getByText(/དཔེ་མཚོན་ཙམ/)).toBeInTheDocument();
    // The title is directly under question 2; the person takes it out.
    await user.click(screen.getByRole("button", { name: "Take out the last line" }));
    expect(question(2)).toHaveValue("དྲི་བ་གཉིས་པ།");
    expect(screen.getByRole("textbox", { name: "Section of question 3 (optional)" })).toHaveValue("སྡེ་ཚན་གསར་པ།");
    await user.click(screen.getByRole("checkbox", { name: "I compared these questions with the original paper." }));
    await user.click(screen.getByRole("button", { name: "Save questions" }));
    expect(await screen.findByText("Saved: 3 questions.")).toBeInTheDocument();
    expect(save).toHaveBeenCalledWith(ID, expect.objectContaining({ base_version: 0, checked: true }));
    expect(save.mock.calls[0][1].questions[2]).toEqual({ text: "དྲི་བ་གསུམ་པ།", section: "སྡེ་ཚན་གསར་པ།" });
    expect(screen.getByRole("link", { name: "Test AI, graded by people" }).getAttribute("href")).toContain(`papers=${ID}`);
    // A change after the check needs a new check.
    await user.type(question(1), "x");
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("splits at the cursor and joins again", async () => {
    const user = userEvent.setup();
    open();
    await paste(user, "1) one two");
    const box = question(1) as HTMLTextAreaElement;
    await user.click(box);
    box.setSelectionRange(3, 3);
    await user.click(screen.getByRole("button", { name: "Split at the cursor" }));
    expect(question(1)).toHaveValue("one");
    expect(question(2)).toHaveValue("two");
    await user.click(screen.getByRole("button", { name: "Join with the question before" }));
    expect(question(1)).toHaveValue("one\ntwo");
  });

  it("warns about a missing number, and keeps the text when someone else saved first", async () => {
    vi.spyOn(examPapersApi, "save").mockRejectedValue(new ArenaRequestError(409, "Changed"));
    const user = userEvent.setup();
    open();
    await paste(user, "1) one\n3) three");
    expect(screen.getByText("The numbers in the paper are 1, 3. Check that no question is missing.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save questions" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Someone else saved this paper");
    expect(question(2)).toHaveValue("three");
  });

  it("asks before leaving with changes that are not saved", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const user = userEvent.setup();
    open();
    await paste(user, "1) one");
    await user.click(screen.getByRole("link", { name: "Back to Tests" }));
    expect(confirm).toHaveBeenCalled();
    await waitFor(() => expect(question(1)).toBeInTheDocument());
  });

  it("asks before the browser's Back button leaves", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const user = userEvent.setup();
    open();
    await paste(user, "1) one");
    window.history.back();
    await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    expect(confirm).toHaveBeenCalledWith("You have changes that are not saved. Leave this page?");
    expect(question(1)).toHaveValue("one");
  });

  it("keeps a section that is already right, and shows the line that was taken out", async () => {
    const user = userEvent.setup();
    open();
    await paste(user, "1) one\nAnswer any one\n\nSECTION C\n2) two");
    await user.click(screen.getByRole("button", { name: "Take out the last line" }));
    expect(screen.getByRole("textbox", { name: "Section of question 2 (optional)" })).toHaveValue("SECTION C");
    expect(screen.getByText("Answer any one")).toBeInTheDocument();
  });

  it("does not save an empty question", async () => {
    const save = vi.spyOn(examPapersApi, "save");
    const user = userEvent.setup();
    open();
    await paste(user, "1) one");
    await user.click(screen.getByRole("button", { name: "Add a question" }));
    await user.click(screen.getByRole("button", { name: "Save questions" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Question 2 is empty.");
    expect(save).not.toHaveBeenCalled();
  });
});
