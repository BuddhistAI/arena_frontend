import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EvaluationSetupForm from "./EvaluationSetupForm";
import { contributionsApi } from "../../api/contributions";
import { examPapersApi } from "../../api/examPapers";
import { platformApi } from "../../api/platform";
import type { ManagedEvaluation } from "../../types/contributions";
import { evaluationFixture, optionsFixture } from "../../test/platformFixtures";
import { paperStudioLink } from "../../data/testSets/sections";
import { missingReferences, parsePastedPairs, parseQuestionFile, rowsToJsonl, sampleFile } from "./questionRows";

const auth = vi.hoisted(() => ({
  isAuthenticated: true, isLoading: false,
  currentUser: { id: "test-user", email: "test@example.org" },
  login: vi.fn(), getToken: vi.fn(), logout: vi.fn(), error: null,
}));
vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => auth }));
const role = vi.hoisted(() => ({ value: "user" }));
vi.mock("../../hooks/useUsers", () => ({ useCurrentUser: () => ({ data: { data: { role: role.value, username: "test-owner" } }, isLoading: false }) }));

describe("reading questions with reference answers", () => {
  it("reads two pasted spreadsheet columns, with quoted line breaks and a header row", () => {
    const rows = parsePastedPairs('Question\tAnswer\nWhat is emptiness?\t"Lack of inherent\nexistence"\nWho wrote it?\t\n');
    expect(rows).toEqual([
      { input: "What is emptiness?", reference: "Lack of inherent\nexistence" },
      { input: "Who wrote it?" },
    ]);
    expect(missingReferences(rows)).toEqual([2]);
  });

  it("reads files by the server's rules, other column names included", () => {
    expect(parseQuestionFile('id,question,expected_answer\nq1,"One, two",Yes\nq2,Three,\n', "q.csv")).toEqual([
      { input: "One, two", reference: "Yes" }, { input: "Three" },
    ]);
    expect(parseQuestionFile('{"input":"A","reference":"B"}\n\n{"text":"C"}\n', "q.jsonl")).toEqual([
      { input: "A", reference: "B" }, { input: "C" },
    ]);
    expect(parseQuestionFile('["Plain", {"input":"X","reference":"Y"}]', "q.json")).toEqual([
      { input: "Plain" }, { input: "X", reference: "Y" },
    ]);
    expect(parseQuestionFile("not json", "q.jsonl")).toBeNull();
  });

  it("writes JSONL for the server and samples that read back the same", () => {
    const rows = [{ input: 'Say "hi", twice', reference: "hi\nhi" }, { input: "No answer" }];
    expect(rowsToJsonl(rows)).toBe('{"input":"Say \\"hi\\", twice","reference":"hi\\nhi"}\n{"input":"No answer"}\n');
    const csv = sampleFile("csv", [rows[0]]);
    expect(parseQuestionFile(csv.content, csv.name)).toEqual([rows[0]]);
    const jsonl = sampleFile("jsonl", [rows[0]]);
    expect(parseQuestionFile(jsonl.content, jsonl.name)).toEqual([rows[0]]);
  });
});

const managed: ManagedEvaluation = {
  ...evaluationFixture, status: "draft", can_manage: true, methods: ["ai"], model_ids: [],
  judge_model_ids: [], reference_mode: "reference", prompt: "", dataset_version: 1,
};

function page(preset = "task=question_answer") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <EvaluationSetupForm preset={new URLSearchParams(preset)} onSaved={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
const goToStep = (user: ReturnType<typeof userEvent.setup>, step: number) =>
  user.click(screen.getByRole("button", { name: new RegExp(`^Step ${step} of 5`) }));
const blobText = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = reject;
  reader.readAsText(blob);
});

beforeEach(() => {
  role.value = "user";
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network call in test")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
  vi.spyOn(contributionsApi, "packages").mockResolvedValue([]);
  vi.spyOn(contributionsApi, "harnesses").mockResolvedValue(["direct-v1"]);
  vi.spyOn(contributionsApi, "publicModelUsage").mockResolvedValue({});
  vi.spyOn(contributionsApi, "availableModels").mockResolvedValue({ models: [] });
});

describe("an exam paper of the Tests page", () => {
  it("starts Studio with its name, the chosen grading, the examiner criteria and assigned reviewers only", async () => {
    const user = userEvent.setup();
    page(paperStudioLink("ai", "Exam paper BB-001: Bodhicaryāvatāra", ["BB-001"]).split("?")[1]);
    expect(await screen.findByLabelText("Evaluation name")).toHaveValue("Exam paper BB-001: Bodhicaryāvatāra");
    await goToStep(user, 3);
    expect((document.getElementById("evaluation-rubric") as HTMLTextAreaElement).value).toMatch(/^You are an examiner at a Tibetan Buddhist monastic college\./);
    for (const step of [2, 3, 4, 5]) {
      await goToStep(user, step);
      // The choice is a list: its shown value is the chosen access.
      if (screen.queryByDisplayValue("Assigned reviewers only")) return;
    }
    throw new Error("No access choice in the five steps");
  });

  it("always asks for assigned reviewers only and no correct answers", () => {
    for (const method of ["human", "ai"] as const) {
      const params = new URLSearchParams(paperStudioLink(method, "Exam paper BB-002 (Nyingma)", ["BB-002"]).split("?")[1]);
      expect(Object.fromEntries(params)).toMatchObject({ action: "create", task: "question_answer", input_language: "bo", method, access: "team", reference_mode: "blind", name: "Exam paper BB-002 (Nyingma)", papers: "BB-002" });
      expect(params.has("rubric")).toBe(method === "ai");
    }
  });
});

describe("the create form with reference answers", () => {
  it("takes pasted questions and answers, marks a missing one, and saves them as JSONL", async () => {
    const create = vi.spyOn(contributionsApi, "createWithInputs").mockResolvedValue(managed);
    const user = userEvent.setup();
    page();
    await user.type(await screen.findByLabelText("Evaluation name"), "Exam with answers");
    await goToStep(user, 2);
    await user.click(screen.getByText("AI grading"));
    await goToStep(user, 3);
    await user.click(screen.getByRole("button", { name: /With reference answers/ }));
    expect(screen.getByText("Add the questions with their reference answers in step 4.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Go to Questions" }));
    expect(screen.getByText(/Give each question its reference answer/)).toBeVisible();
    // A file can hold the answers too: only formats that can carry them.
    expect(screen.getByLabelText("Or upload a file")).toHaveAttribute("accept", ".csv,.json,.jsonl");
    expect(screen.getByRole("button", { name: "CSV" })).toBeVisible();

    await user.click(screen.getByLabelText("Paste questions and reference answers"));
    await user.paste("What are the two truths?\tConventional and ultimate.\nWho wrote the Bodhicaryāvatāra?\t");
    expect(screen.getByText("2 questions · 1 with a reference answer")).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent("1 question has no reference answer yet: number 2.");
    const table = within(screen.getByRole("table"));
    expect(table.getByText("Conventional and ultimate.")).toBeVisible();
    expect(table.getByText("Missing")).toBeVisible();

    await goToStep(user, 3);
    expect(screen.getByText("1 of 2 questions have no reference answer yet.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Save draft" }));
    expect(create).not.toHaveBeenCalled();
    expect(await screen.findByText("Include a reference answer for every question.")).toBeVisible();

    await user.click(screen.getByLabelText("Paste questions and reference answers"));
    await user.paste("Śāntideva.");
    await goToStep(user, 3);
    expect(screen.getByText("All 2 questions have a reference answer.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    const sent = create.mock.calls[0][1].get("inputs_file") as File;
    expect(sent.name).toBe("questions.jsonl");
    expect((await blobText(sent)).trim().split("\n").map((line) => JSON.parse(line))).toEqual([
      { input: "What are the two truths?", reference: "Conventional and ultimate." },
      { input: "Who wrote the Bodhicaryāvatāra?", reference: "Śāntideva." },
    ]);
    expect(create.mock.calls[0][0]).toEqual(expect.objectContaining({ methods: ["ai"], reference_mode: "reference" }));
  });

  it("shows each question of an uploaded file next to its answer", async () => {
    vi.spyOn(contributionsApi, "previewQuestions").mockResolvedValue({ count: 2, input_chars: 10, references: 1, reference_chars: 5 });
    const user = userEvent.setup();
    page();
    await goToStep(user, 2);
    await user.click(screen.getByText("AI grading"));
    await goToStep(user, 3);
    await user.click(screen.getByRole("button", { name: /With reference answers/ }));
    await goToStep(user, 4);
    const file = new File(['{"input":"First?","reference":"Yes."}\n{"question":"Second?"}\n'], "exam.jsonl");
    await user.upload(screen.getByLabelText("Or upload a file"), file);
    const table = within(await screen.findByRole("table"));
    expect(table.getByText("First?")).toBeVisible();
    expect(table.getByText("Yes.")).toBeVisible();
    expect(table.getByText("Second?")).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent("number 2");
    await goToStep(user, 3);
    expect(screen.getByText("1 of 2 questions have no reference answer yet.")).toBeVisible();
  });
});

describe("the questions of exam papers", () => {
  const combined = {
    cases: [{ id: "a", input: "First made-up question" }, { id: "b", input: "Second made-up question" }],
    papers: [{ id: "BB-089", version: 2, checked: false }, { id: "BB-090", version: 1, checked: true }],
    repeated: 1,
  };

  it("fill the questions step for the team, keep access closed, and send the papers instead of a file", async () => {
    role.value = "admin";
    vi.spyOn(examPapersApi, "combined").mockResolvedValue(combined);
    const create = vi.spyOn(contributionsApi, "createWithInputs").mockResolvedValue(managed);
    const user = userEvent.setup();
    page(paperStudioLink("human", "Dzongsar: 2 exam papers", ["BB-089", "BB-090"]).split("?")[1]);
    await goToStep(user, 4);
    expect(await screen.findByText("2 questions · 2 papers")).toBeInTheDocument();
    expect(screen.getByText("Not checked against the original paper: BB-089.")).toBeInTheDocument();
    expect(screen.getByText("1 repeated question is used only once.")).toBeInTheDocument();
    expect(screen.getByText("First made-up question")).toBeInTheDocument();
    await goToStep(user, 5);
    expect(screen.getByDisplayValue("Assigned reviewers only")).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() => expect(create).toHaveBeenCalled());
    const files = create.mock.calls[0][1] as FormData;
    expect(files.get("exam_papers")).toBe("BB-089:2,BB-090:1");
    expect(files.has("inputs_file")).toBe(false);
  });

  it("are not loaded for a person outside the team", async () => {
    const load = vi.spyOn(examPapersApi, "combined");
    const user = userEvent.setup();
    page(paperStudioLink("human", "Dzongsar: 2 exam papers", ["BB-089"]).split("?")[1]);
    await goToStep(user, 4);
    expect(load).not.toHaveBeenCalled();
    expect(screen.queryByText("Use exam papers")).not.toBeInTheDocument();
  });

  it("take their name and source with them when they are cleared", async () => {
    role.value = "admin";
    vi.spyOn(examPapersApi, "combined").mockResolvedValue(combined);
    const user = userEvent.setup();
    page(paperStudioLink("human", "Dzongsar: 2 exam papers", ["BB-089", "BB-090"]).split("?")[1]);
    await goToStep(user, 4);
    await screen.findByText("2 questions · 2 papers");
    expect(screen.getByDisplayValue("Dzongsar Shedra Chökyi Lodrö")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear inputs" }));
    expect(screen.queryByDisplayValue("Dzongsar Shedra Chökyi Lodrö")).not.toBeInTheDocument();
    await goToStep(user, 1);
    expect(screen.getByLabelText("Evaluation name")).toHaveValue("");
  });

  it("are removed with a reason when reference answers are chosen", async () => {
    role.value = "admin";
    vi.spyOn(examPapersApi, "combined").mockResolvedValue(combined);
    const user = userEvent.setup();
    page(paperStudioLink("ai", "Dzongsar: 2 exam papers", ["BB-089", "BB-090"]).split("?")[1]);
    await goToStep(user, 4);
    await screen.findByText("2 questions · 2 papers");
    await goToStep(user, 3);
    await user.click(screen.getByRole("button", { name: /With reference answers/ }));
    expect(await screen.findByText(/^The exam papers were removed/)).toBeVisible();
  });

  it("leave no name or source behind when the method changes to a scorer", async () => {
    role.value = "admin";
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.spyOn(examPapersApi, "combined").mockResolvedValue(combined);
    const user = userEvent.setup();
    page(paperStudioLink("human", "Dzongsar: 2 exam papers", ["BB-089", "BB-090"]).split("?")[1]);
    await goToStep(user, 4);
    await screen.findByText("2 questions · 2 papers");
    await goToStep(user, 2);
    await user.click(document.querySelector<HTMLInputElement>("input[type=radio][value=script]") ?? screen.getByText("Rule-based grading"));
    await goToStep(user, 4);
    expect(screen.queryByDisplayValue("Dzongsar Shedra Chökyi Lodrö")).not.toBeInTheDocument();
    await goToStep(user, 1);
    expect(screen.getByLabelText("Evaluation name")).toHaveValue("");
  });

  it("do not replace what the person pastes while they load", async () => {
    role.value = "admin";
    let answer: (value: typeof combined) => void = () => {};
    vi.spyOn(examPapersApi, "combined").mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    const user = userEvent.setup();
    page(paperStudioLink("human", "Dzongsar: 2 exam papers", ["BB-089", "BB-090"]).split("?")[1]);
    await goToStep(user, 4);
    await user.click(screen.getByLabelText(/^Paste questions/));
    await user.paste("My own question");
    answer(combined);
    await waitFor(() => expect(screen.getByLabelText(/^Paste questions/)).toHaveValue("My own question"));
    expect(screen.queryByText("2 questions · 2 papers")).not.toBeInTheDocument();
  });
});
