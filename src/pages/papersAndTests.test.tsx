import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CreatePaper from "./CreatePaper";
import PaperPage from "./PaperPage";
import StartTest from "./StartTest";
import Studio from "./Studio";
import { contributionsApi } from "../api/contributions";
import { testPath } from "../components/papers/kinds";
import { challengeApi } from "../api/challenge";
import { papersApi } from "../api/papers";
import { platformApi } from "../api/platform";
import { LetAIsAnswer } from "../components/studio/LetAIsAnswer";
import type { ManagedEvaluation } from "../types/contributions";
import type { PaperDetail } from "../types/papers";
import { evaluationFixture, optionsFixture, paperFixture } from "../test/platformFixtures";

const auth = vi.hoisted(() => ({ isAuthenticated: true, isLoading: false, currentUser: { id: "test-user" }, login: vi.fn(), getToken: vi.fn() }));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => auth }));

const Address = () => { const { pathname, search } = useLocation(); return <output data-testid="address">{pathname}{search}</output>; };
const address = () => new URL(screen.getByTestId("address").textContent!, "https://example.org");
function page(route: string) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <MemoryRouter initialEntries={[route]}>
        <Address />
        <Routes>
          <Route path="/tests/new" element={<CreatePaper />} />
          <Route path="/tests/paper/:id" element={<PaperPage />} />
          <Route path="/evaluations/new" element={<StartTest />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
const contents = (file: Blob) => new Promise<string>((resolve) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.readAsText(file);
});

const MODELS = ["test/one", "test/two", "test/three", "test/judge", "test/extra"].map((id) => ({
  id, name: id, provider: "OpenRouter", released_at: "2026-01-01", prompt_price_per_million: "1", completion_price_per_million: "2",
}));
const suggestion = (id: string) => ({ model_id: id, name: id });

beforeEach(() => {
  auth.isAuthenticated = true;
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network call in test")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
  vi.spyOn(contributionsApi, "availableModels").mockResolvedValue({ models: MODELS } as never);
  vi.spyOn(contributionsApi, "modelSuggestions").mockResolvedValue({ contestants: ["test/one", "test/two", "test/three"].map(suggestion), judges: [suggestion("test/judge")] } as never);
  vi.spyOn(papersApi, "texts").mockResolvedValue({ role: "owner", name: "", kind: "recordings", language: "bo", rules: "", files: [] });
  vi.spyOn(papersApi, "drafts").mockResolvedValue({ run: null, total: 0, ready: 0, failed: 0, again: 0, again_usd: 0, files: [] });
  vi.spyOn(contributionsApi, "ownKeys").mockResolvedValue({ key: null, providers: [] } as never);
});

describe("Create an exam paper", () => {
  it("saves typed questions for their maker only, and says nothing about AIs to choose, grading or cost", async () => {
    const user = userEvent.setup();
    const create = vi.spyOn(papersApi, "create").mockResolvedValue(paperFixture({ id: "new-paper" }));
    page("/tests/new");
    expect(screen.queryByText(/Who grades|Cost|Prompt/)).not.toBeInTheDocument();
    // In a new tab, so that nothing typed here is lost.
    const withAi = screen.getByRole("link", { name: "Collect them with your AI" });
    expect(withAi).toHaveAttribute("href", "/docs#create-a-benchmark");
    expect(withAi).toHaveAttribute("target", "_blank");
    await user.type(screen.getByLabelText("Name"), "Refuge questions");
    await user.click(screen.getByRole("button", { name: "Save the exam paper" }));
    expect(screen.getByText("Add at least one question.")).toBeVisible();
    expect(create).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("One on each line"), "What is refuge?{Enter}What is karma?");
    expect(screen.getByText("2 questions")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Save the exam paper" }));
    await waitFor(() => expect(address().pathname).toBe("/tests/paper/new-paper"));
    const [setup, file] = create.mock.calls[0];
    expect(setup).toEqual({ name: "Refuge questions", kind: "written", input_language: "bo", output_language: "bo", access: "private", rights_confirmed: false });
    expect((await contents(file)).trim().split("\n").map((line) => JSON.parse(line))).toEqual([{ question: "What is refuge?" }, { question: "What is karma?" }]);
  });

  it("asks for the maker, the license and the permission before everyone can see a paper", async () => {
    const user = userEvent.setup();
    const create = vi.spyOn(papersApi, "create").mockResolvedValue(paperFixture());
    page("/tests/new?kind=translations&name=Verses&input_language=bo&output_language=fr");
    expect(screen.getByRole("radio", { name: "Translations" })).toBeChecked();
    await user.type(screen.getByLabelText("One on each line"), "Verse");
    await user.click(screen.getByRole("radio", { name: "Everyone" }));
    expect(screen.getByText(/^Everyone can see the questions/)).toBeVisible();
    expect(screen.getByRole("checkbox", { name: /I have permission to share it/ })).toBeRequired();
    await user.type(screen.getByLabelText("Who made this exam paper?"), "Test college");
    await user.selectOptions(screen.getByLabelText("License"), "CC BY 4.0");
    await user.click(screen.getByRole("checkbox", { name: /I have permission to share it/ }));
    await user.click(screen.getByRole("button", { name: "Save the exam paper" }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(create.mock.calls[0][0]).toMatchObject({ kind: "translations", input_language: "bo", output_language: "fr", access: "public", maker: "Test college", license: "CC BY 4.0", rights_confirmed: true });
  });

  it("asks for a table with the correct answers when only a program can grade", async () => {
    const user = userEvent.setup();
    page("/tests/new?kind=letters");
    expect(screen.queryByRole("textbox", { name: "One on each line" })).not.toBeInTheDocument();
    await user.upload(screen.getByLabelText("The questions and the correct answers"), new File(["question,A,B,answer\nWhich?,One,Two,\n"], "exam.csv", { type: "text/csv" }));
    expect(await screen.findByText("Number 1 has no correct answer.")).toBeVisible();
  });

  it("takes recordings before anyone wrote their texts, and says what is for practice", async () => {
    const user = userEvent.setup();
    const create = vi.spyOn(papersApi, "create").mockResolvedValue(paperFixture());
    page("/tests/new?kind=recordings&name=Teachings");
    await user.upload(screen.getByLabelText("The table"), new File(["file,answer,set\na.mp3,,practice\nb.mp3,,\nc.mp3,ཀ,exam\n"], "clips.csv", { type: "text/csv" }));
    expect(await screen.findByText('Number 3: write practice or test in the column "set".')).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Remove clips.csv" }));
    await user.upload(screen.getByLabelText("The table"), new File(["file,answer,set\na.mp3,,Practice\nb.mp3,  ,\nc.mp3,ཀ,test\n"], "clips.csv", { type: "text/csv" }));
    expect(await screen.findByText("3 recordings, 1 with the correct text · 1 for practice")).toBeVisible();
    expect(screen.getByText("Add the zip file.")).toBeVisible();
    await user.upload(screen.getByLabelText("A zip file with the recordings"), new File(["zip"], "clips.zip"));
    await user.click(screen.getByRole("radio", { name: "Everyone" }));
    expect(screen.getByText(/Others see the names of the files, not the files/)).toBeVisible();
    await user.click(screen.getByRole("radio", { name: "Only me" }));
    await user.click(screen.getByRole("button", { name: "Save the exam paper" }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(create.mock.calls[0][0]).toMatchObject({ kind: "recordings" });
  });

  it("saves text files as whole passages", async () => {
    const user = userEvent.setup();
    const create = vi.spyOn(papersApi, "create").mockResolvedValue(paperFixture());
    page("/tests/new?kind=other&task=segmentation&name=Passages");
    expect(screen.getByText(/A TXT or MD file is one passage/)).toBeVisible();
    await user.upload(screen.getByLabelText("Upload a file"), [new File(["ཀ།\nཁ།"], "a.txt"), new File(["ག།"], "b.md")]);
    expect(await screen.findByText("2 questions")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Save the exam paper" }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect((await contents(create.mock.calls[0][1])).trim().split("\n").map((line) => JSON.parse(line))).toEqual([{ question: "ཀ།\nཁ།" }, { question: "ག།" }]);
  });

  it("takes the answers from a second file, and says when the two do not fit", async () => {
    const user = userEvent.setup();
    const create = vi.spyOn(papersApi, "create").mockResolvedValue(paperFixture());
    page("/tests/new?name=Two+files");
    expect(screen.queryByLabelText("Add the answers from a second file")).not.toBeInTheDocument();
    await user.upload(screen.getByLabelText("Upload a file"), new File(['{"id":"1","question":"What is refuge?"}'], "questions.jsonl"));
    await user.upload(await screen.findByLabelText("Add the answers from a second file"), new File(['{"id":"9","answer":"Trust"}'], "key.jsonl"));
    expect(await screen.findByRole("alert")).toHaveTextContent("The two files do not fit together");
    await user.upload(screen.getByLabelText("Add the answers from a second file"), new File(['{"id":"1","answer":"Trust"}'], "key.jsonl"));
    expect(await screen.findByText("Trust", { exact: false })).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Add the answers from a second file")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save the exam paper" }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(JSON.parse(await contents(create.mock.calls[0][1]))).toEqual({ id: "1", question: "What is refuge?", answer: "Trust" });
  });

  it("asks a visitor to sign in", () => {
    auth.isAuthenticated = false;
    page("/tests/new");
    expect(screen.getByText("Sign in to create an exam paper")).toBeVisible();
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();
  });
});

describe("Start a test", () => {
  const start = async (paper = paperFixture({ owned: true })) => {
    vi.spyOn(papersApi, "list").mockResolvedValue([paper]);
    const create = vi.spyOn(contributionsApi, "createEvaluation").mockResolvedValue({ ...evaluationFixture, id: "new-test" } as ManagedEvaluation);
    page(`/evaluations/new?paper=${paper.id}`);
    await screen.findByText("Who grades?");
    return create;
  };

  it("takes a paper, suggests the AIs and lets people grade, with no question to write", async () => {
    const user = userEvent.setup();
    const create = await start();
    expect(await screen.findByRole("button", { name: /Remove test\/three/ })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: /^People/ })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /^AI judge/ })).not.toBeChecked();
    expect(screen.queryByText(/A program/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save and check" }));
    await waitFor(() => expect(address().search).toBe("?evaluation=new-test&created=1"));
    expect(create.mock.calls[0][0]).toMatchObject({
      paper_id: "test-paper", methods: ["human"], model_ids: ["test/one", "test/two", "test/three"], judge_model_ids: [], rubric: null, participant_access: "team",
    });
  });

  it("lets people and an AI judge grade the same answers", async () => {
    const user = userEvent.setup();
    const create = await start();
    await screen.findByRole("button", { name: /Remove test\/three/ });
    await user.click(screen.getByRole("checkbox", { name: /^AI judge/ }));
    expect(screen.getByText("Both grade the same answers.")).toBeVisible();
    // The cost is always in sight, never behind an (i).
    expect(screen.getByText(/for the AI judge\./)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Save and check" }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(create.mock.calls[0][0]).toMatchObject({ methods: ["human", "ai"], judge_model_ids: ["test/judge"], reference_mode: "blind", rubric: expect.stringMatching(/^A good answer/) });
  });

  it("says what is missing: two AIs, and someone who grades", async () => {
    const user = userEvent.setup();
    const create = await start();
    for (const name of ["one", "two"]) await user.click(await screen.findByRole("button", { name: new RegExp(`Remove test/${name}`) }));
    await user.click(screen.getByRole("button", { name: "Save and check" }));
    expect(screen.getByText("Choose at least two AIs.")).toBeVisible();
    await user.click(screen.getByRole("checkbox", { name: /^People/ }));
    expect(screen.getByText("Choose who grades.")).toBeVisible();
    expect(create).not.toHaveBeenCalled();
  });

  it("offers a program only when the paper allows it, alone, and then asks for no AIs", async () => {
    const user = userEvent.setup();
    const create = await start(paperFixture({ kind: "letters", owned: true, has_key: true, grading: { human: false, ai: false, program: true, gemba: false, key_for_judge: false } }));
    expect(screen.getByText(/A program, with the answer key/)).toBeVisible();
    expect(screen.queryByRole("checkbox", { name: /^People|^AI judge/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "AIs" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save and check" }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(create.mock.calls[0][0]).toMatchObject({ methods: ["script"], model_ids: [], prompt: null });
  });

  it("refuses what one test may not spend, before anything is saved", async () => {
    const user = userEvent.setup();
    vi.mocked(contributionsApi.availableModels).mockResolvedValue({ models: MODELS.map((model) => ({ ...model, completion_price_per_million: "5000" })) } as never);
    const create = await start();
    await screen.findByRole("button", { name: /Remove test\/three/ });
    await user.click(screen.getByRole("checkbox", { name: /^AI judge/ }));
    expect(await screen.findByText(/^The answers would cost about/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Save and check" })).toBeDisabled();
    expect(create).not.toHaveBeenCalled();
  });

  it("asks for a paper first when there is none", async () => {
    vi.spyOn(papersApi, "list").mockResolvedValue([]);
    page("/evaluations/new");
    expect(await screen.findByText("You need an exam paper first.")).toBeVisible();
    expect(screen.getByRole("link", { name: "Create an exam paper" })).toHaveAttribute("href", "/tests/new");
  });
});

it("opens the short form for a paper that only a program can grade", () => {
  const { grading } = paperFixture();
  expect(testPath({ id: "a", grading })).toBe("/studio?action=create&source=skill&paper=a");
  expect(testPath({ id: "a", grading: { ...grading, human: false, ai: false, program: true } })).toBe("/evaluations/new?paper=a");
});

describe("Test a skill", () => {
  beforeEach(() => {
    vi.spyOn(contributionsApi, "packages").mockResolvedValue([]);
    vi.spyOn(contributionsApi, "harnesses").mockResolvedValue([]);
  });

  it("keeps the paper chosen on Start a test", async () => {
    vi.spyOn(papersApi, "list").mockResolvedValue([paperFixture()]);
    page("/evaluations/new?paper=test-paper");
    expect(await screen.findByRole("link", { name: "Test a skill" })).toHaveAttribute("href", "/studio?action=create&source=skill&paper=test-paper");
  });

  it("asks for a paper first, and only offers those people can grade", async () => {
    const user = userEvent.setup();
    const paper = paperFixture({ owned: true });
    const program = paperFixture({ id: "letters", name: "Letters", kind: "letters", owned: true, grading: { ...paper.grading, human: false, ai: false, program: true, key_for_judge: false } });
    vi.spyOn(papersApi, "list").mockResolvedValue([paper, program]);
    page("/studio?action=create&source=skill");
    const choice = await screen.findByLabelText("Exam paper");
    expect(within(choice).queryByRole("option", { name: "Letters" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Test name")).not.toBeInTheDocument();
    await user.selectOptions(choice, paper.name);
    expect(await screen.findByLabelText("Test name")).toHaveValue(paper.name);
    expect(Object.fromEntries(address().searchParams)).toEqual({ action: "create", source: "skill", paper: paper.id });
  });

  it("offers rule-based grading for translations with their answers, and the AI that judges can be changed", async () => {
    const user = userEvent.setup();
    const { grading } = paperFixture();
    const paper = paperFixture({ owned: true, kind: "translations", task: "translation", input_language: "bo", has_key: true, grading: { ...grading, gemba: true } });
    vi.spyOn(papersApi, "list").mockResolvedValue([paper]);
    const text = (preset: string) => ({ type: "string", default: preset });
    vi.spyOn(challengeApi, "getScorers").mockResolvedValue([
      { name: "cer", label: "Character errors", direction: "lower_is_better", parameter_schema: {} },
      { name: "gemba_da", label: "GEMBA", direction: "higher_is_better",
        parameter_schema: { properties: { judge_model: text("test/default-judge"), source_language: text("Tibetan"), target_language: text("English") } } },
    ] as unknown as Awaited<ReturnType<typeof challengeApi.getScorers>>);
    const create = vi.spyOn(contributionsApi, "createEvaluation").mockResolvedValue({ ...evaluationFixture, id: "new-test" } as ManagedEvaluation);
    page("/studio?action=create&source=skill&paper=test-paper");
    const choice = await screen.findByRole("radio", { name: /Rule-based grading/ });
    expect(screen.queryByText(/receives the correct answers/)).not.toBeInTheDocument();
    await user.click(choice);
    // The cost and who gets the answers are in sight before anything is saved.
    expect(screen.getByText(/Each entry costs money.*receives the correct answers/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("button", { name: /^Step 2 of 3: ?Scoring$/ })).toHaveAttribute("aria-current", "step");
    // Only the method for translations; the languages come from the paper.
    const method = await screen.findByLabelText("Scoring method");
    expect(method).toHaveValue("gemba_da");
    expect(within(method).getAllByRole("option")).toHaveLength(1);
    expect(screen.queryByLabelText("source language")).not.toBeInTheDocument();
    const judge = screen.getByLabelText("judge model");
    expect(judge).toHaveValue("test/default-judge");
    await user.clear(judge);
    await user.type(judge, "test/other-judge");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(within(screen.getByRole("region", { name: "Review" })).getByText(/Rule-based grading · AI judge with the answer key \(GEMBA\)/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Save draft/ }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(create.mock.calls[0][0]).toMatchObject({ paper_id: paper.id, methods: ["script"], scorer: { name: "gemba_da", params: { judge_model: "test/other-judge" } }, model_ids: [], prompt: null, rubric: null });
  });

  it("lets the server choose the program for corrected texts", async () => {
    const user = userEvent.setup();
    const { grading } = paperFixture();
    vi.spyOn(papersApi, "list").mockResolvedValue([paperFixture({ owned: true, kind: "other", task: "text_correction", has_key: true, grading: { ...grading, program: true } })]);
    const create = vi.spyOn(contributionsApi, "createEvaluation").mockResolvedValue({ ...evaluationFixture, id: "new-test" } as ManagedEvaluation);
    page("/studio?action=create&source=skill&paper=test-paper");
    await user.click(await screen.findByRole("radio", { name: /Rule-based grading/ }));
    expect(screen.queryByText(/Each entry costs money/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Step \d of 2/ })).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: /Save draft/ }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(create.mock.calls[0][0]).toMatchObject({ methods: ["script"], scorer: null });
  });

  it.each([
    ["has no correct answers", { owned: true }, "if you add the correct answers"],
    ["belongs to someone else", { has_key: true }, "Only its maker can start a test"],
    ["asks for written answers", { owned: true, has_key: true, kind: "written", task: "question_answer" }, "no automatic score"],
  ] as const)("greys out rule-based grading, with the reason, when the paper %s", async (_, changes, reason) => {
    vi.spyOn(papersApi, "list").mockResolvedValue([paperFixture({ kind: "translations", task: "translation", ...changes })]);
    page("/studio?action=create&source=skill&paper=test-paper");
    const choice = await screen.findByRole("radio", { name: /Rule-based grading/ });
    expect(choice).toBeDisabled();
    expect(choice).toHaveAccessibleDescription(expect.stringContaining(reason));
  });

  it("says why a paper that a program grades cannot be used", async () => {
    const { grading } = paperFixture();
    vi.spyOn(papersApi, "list").mockResolvedValue([paperFixture({ grading: { ...grading, human: false, ai: false, program: true } })]);
    page("/studio?action=create&source=skill&paper=test-paper");
    expect(await screen.findByRole("alert")).toHaveTextContent("cannot test a skill");
    expect(screen.queryByLabelText("Test name")).not.toBeInTheDocument();
  });

  it("takes the questions, the task and the languages from the paper, and invites people only", async () => {
    const user = userEvent.setup();
    const paper = paperFixture({ owned: true });
    vi.spyOn(papersApi, "list").mockResolvedValue([paper]);
    const create = vi.spyOn(contributionsApi, "createEvaluation").mockResolvedValue({ ...evaluationFixture, id: "new-test" } as ManagedEvaluation);
    page("/studio?action=create&source=skill&paper=test-paper");
    // What is tested and the questions come from the paper: only three steps are left.
    const steps = await screen.findAllByRole("button", { name: /^Step \d of/ });
    expect(steps.map((step) => step.textContent)).toEqual([
      expect.stringContaining("Step 1 of 3"), expect.stringContaining("Step 2 of 3"), expect.stringContaining("Step 3 of 3"),
    ]);
    expect(steps[0]).toHaveAttribute("aria-current", "step");
    expect(document.querySelector('[data-step="1"], [data-step="4"], input[type="file"]')).toBeNull();
    expect(screen.queryByLabelText("Task")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByLabelText("Prompt")).toHaveValue("Answer the question in English. Give only the answer.");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(steps[2]).toHaveAttribute("aria-current", "step");
    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Test name")).toBeVisible();
    expect(screen.getByLabelText("Test name")).toHaveValue(paper.name);
    // The estimate counts the questions of the paper.
    const review = within(screen.getByRole("region", { name: "Review" }));
    expect(review.getAllByText(new RegExp(`^${paper.question_count} questions`)).length).toBeGreaterThan(1);
    expect(review.getAllByRole("button", { name: /^Change/ })).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: /Save draft/ }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(create.mock.calls[0][0]).toMatchObject({
      paper_id: paper.id, methods: ["human"], task: paper.task, input_language: paper.input_language, output_language: paper.output_language, participant_access: "team",
    });
  });
});

describe("A paper's page", () => {
  const detail = (changes: Partial<PaperDetail> = {}): PaperDetail => ({
    ...paperFixture({ owned: true, has_key: true }), questions: [{ id: "q1", input: "What is refuge?", answer: "Trust" }],
    tests: [{ id: "t1", name: "First test", status: "published", methods: ["human", "ai"], paper_version: 1, can_participate: true }], ...changes,
  });

  it("leaves the AIs' answers to written questions to a test", async () => {
    vi.spyOn(papersApi, "paper").mockResolvedValue(detail({ kind: "written" }));
    page("/tests/paper/test-paper");
    expect(await screen.findByRole("link", { name: /Test AIs with it/ })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Answers by AIs" })).not.toBeInTheDocument();
    expect(papersApi.drafts).not.toHaveBeenCalled();
  });

  it("leaves the AIs' translations to a test", async () => {
    vi.spyOn(papersApi, "paper").mockResolvedValue(detail({ kind: "translations" }));
    page("/tests/paper/test-paper");
    expect(await screen.findByRole("link", { name: /Test AIs with it/ })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Answers by AIs" })).not.toBeInTheDocument();
    expect(papersApi.drafts).not.toHaveBeenCalled();
  });

  it("keeps the drafts of recordings", async () => {
    vi.spyOn(papersApi, "paper").mockResolvedValue(detail({ kind: "recordings" }));
    page("/tests/paper/test-paper");
    expect(await screen.findByRole("heading", { name: "Drafts by AIs" })).toBeVisible();
  });

  it("keeps the drafts of page images", async () => {
    vi.spyOn(papersApi, "paper").mockResolvedValue(detail({ kind: "pages" }));
    page("/tests/paper/test-paper");
    expect(await screen.findByRole("heading", { name: "Drafts by AIs" })).toBeVisible();
  });

  it("still lets people grade the answers that AIs gave before", async () => {
    vi.spyOn(papersApi, "paper").mockResolvedValue(detail({ kind: "written" }));
    vi.spyOn(papersApi, "grades").mockResolvedValue({ role: "owner", name: "P", kind: "written", language: "en", experts: [],
      questions: [{ id: "q1", input: "What is refuge?", answers: 4, status: "open", graded_by: 0, differ: false }] });
    page("/tests/paper/test-paper");
    expect(await screen.findByText("0 of 1 questions graded")).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Answers by AIs" })).not.toBeInTheDocument();
  });

  it("shows its maker the correct answers, the tests made with it, and asks once more before deleting", async () => {
    const user = userEvent.setup();
    vi.spyOn(papersApi, "paper").mockResolvedValue(detail());
    const remove = vi.spyOn(papersApi, "remove").mockResolvedValue(undefined);
    page("/tests/paper/test-paper?saved=1");
    expect(await screen.findByText("Your exam paper is saved.")).toBeVisible();
    expect(screen.getByText("Trust")).toBeVisible();
    expect(screen.getByRole("link", { name: "First test" })).toHaveAttribute("href", "/studio?evaluation=t1");
    expect(screen.getAllByRole("link", { name: /Test AIs with it/ })[0]).toHaveAttribute("href", "/studio?action=create&source=skill&paper=test-paper");
    await user.click(screen.getByText("Change this exam paper"));
    await user.click(screen.getByRole("button", { name: "Delete the exam paper" }));
    expect(remove).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Yes, delete it" }));
    await waitFor(() => expect(address().pathname).toBe("/tests"));
    expect(remove).toHaveBeenCalledWith("test-paper");
  });

  it("lists the versions once the questions were replaced, and opens an older one", async () => {
    const user = userEvent.setup();
    const row = { question_count: 1, has_key: false, answered_count: 0, practice_count: 0, note: "", created_at: "2026-12-20T10:00:00" };
    vi.spyOn(papersApi, "paper").mockResolvedValue(detail({ version: 2, versions: [{ ...row, version: 2, note: "Clearer words" }, { ...row, version: 1 }] }));
    const read = vi.spyOn(papersApi, "version").mockResolvedValue({ version: 1, questions: [{ id: "q1", input: "The first words", answer: null }] });
    const replace = vi.spyOn(papersApi, "replaceQuestions").mockResolvedValue(paperFixture());
    page("/tests/paper/test-paper");
    const versions = within(await screen.findByRole("region", { name: "Versions" }));
    expect(versions.getByText("Clearer words")).toBeVisible();
    expect(versions.getAllByRole("button")).toHaveLength(1);
    expect(read).not.toHaveBeenCalled();
    await user.click(versions.getByRole("button", { name: "Show version 1" }));
    expect(await versions.findByText("The first words")).toBeVisible();
    expect(read).toHaveBeenCalledWith("test-paper", 1);
    await user.click(versions.getByRole("button", { name: "Hide version 1" }));
    expect(versions.queryByText("The first words")).not.toBeInTheDocument();

    await user.click(screen.getByText("Change this exam paper"));
    await user.type(screen.getByLabelText("One on each line"), "New question");
    await user.type(screen.getByLabelText("What changed? (optional)"), "One question");
    await user.click(screen.getByRole("button", { name: "Replace them" }));
    await waitFor(() => expect(replace).toHaveBeenCalledOnce());
    expect(replace.mock.calls[0][3]).toBe("One question");
  });

  it("shows no versions of a paper that never changed", async () => {
    vi.spyOn(papersApi, "paper").mockResolvedValue(detail({ versions: [] }));
    page("/tests/paper/test-paper");
    expect(await screen.findByText("Trust")).toBeVisible();
    expect(screen.queryByText("Versions")).not.toBeInTheDocument();
  });

  it("tells other people that the correct answers are private, and lets them change nothing", async () => {
    vi.spyOn(papersApi, "paper").mockResolvedValue(detail({ owned: false, can_manage: false, access: "public", publisher: "test-maker", questions: [{ id: "q1", input: "What is refuge?" }], tests: [] }));
    page("/tests/paper/test-paper");
    expect(await screen.findByText("The correct answers are kept private.")).toBeVisible();
    expect(screen.getByText("Shared by test-maker, not reviewed")).toBeVisible();
    expect(screen.queryByText("Change this exam paper")).not.toBeInTheDocument();
  });
});

describe("Recordings whose correct texts come later", () => {
  const nobody = { human: false, ai: false, program: false, gemba: false, key_for_judge: false };
  const clips = (changes: Partial<PaperDetail> = {}): PaperDetail => ({
    ...paperFixture({ owned: true, kind: "recordings", task: "transcription", question_count: 3, answered_count: 1, grading: nobody }),
    questions: [
      { id: "1", input: "a.mp3", file: "a.mp3", set: "test", answer: "ཀ" },
      { id: "2", input: "b.mp3", file: "b.mp3", set: "test", answer: null },
      { id: "3", input: "c.mp3", file: "c.mp3", set: "test", answer: null },
    ], tests: [], ...changes,
  });

  it("says how many are ready and lets the maker add texts in parts", async () => {
    const user = userEvent.setup();
    vi.spyOn(papersApi, "paper").mockResolvedValue(clips());
    const add = vi.spyOn(papersApi, "addAnswers").mockResolvedValue(paperFixture());
    page("/tests/paper/test-paper");
    expect(await screen.findByText("1 of 3 have a correct text")).toBeVisible();
    expect(screen.getAllByText("No correct text yet")).toHaveLength(2);
    expect(screen.queryByText("Only its maker can start a test")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Test AIs with it/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Test AIs with it" })).toBeDisabled();
    expect(screen.getByRole("progressbar", { name: "Correct texts" })).toHaveAttribute("aria-valuenow", "1");
    await user.click(screen.getByRole("button", { name: "Add texts from a table" }));
    const form = within(screen.getByRole("form", { name: "Add correct texts" }));
    expect(screen.getByRole("heading", { name: "Add correct texts" })).toHaveFocus();
    expect(form.getByText("All recordings stay. An empty cell changes nothing.")).toBeVisible();
    const choose = async (content: string) => {
      const remove = form.queryByRole("button", { name: /^Remove/ });
      if (remove) await user.click(remove);
      await user.upload(form.getByLabelText("The table"), new File([content], "texts.csv", { type: "text/csv" }));
    };
    await choose("file,answer\nz.mp3,ཀ\n");
    expect(await form.findByRole("alert")).toHaveTextContent('this exam paper has no file "z.mp3"');
    expect(form.getByRole("button", { name: "Save" })).toBeDisabled();
    await choose("file,answer\na.mp3,\nb.mp3,\n");
    expect(await form.findByRole("alert")).toHaveTextContent("This table changes nothing.");
    await choose("file,answer,set\na.mp3,ཁ,\nb.mp3,ག,\nc.mp3,,practice\n");
    expect(await form.findByText("1 new text · 1 text changes · 1 between practice and test")).toBeVisible();
    await user.click(form.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(add).toHaveBeenCalledOnce());
    expect(add.mock.calls[0][0]).toBe("test-paper");
    expect(await form.findByText("Saved.")).toBeVisible();
  });

  it("counts test examples only, and asks for one when all are for practice", async () => {
    const { questions } = clips();
    vi.spyOn(papersApi, "paper").mockResolvedValue(clips({ practice_count: 1, questions: [{ ...questions[2], set: "practice" }, ...questions.slice(0, 2)] }));
    const first = page("/tests/paper/test-paper");
    expect(await screen.findByText("1 of 2 test examples have a correct text")).toBeVisible();
    expect(screen.getByText(/^1 for practice\. .*never count in a score/)).toBeVisible();
    expect(screen.getByText("Practice")).toBeVisible();
    expect(screen.getAllByText("Test", { selector: "li span" })).toHaveLength(2);
    first.unmount();
    vi.spyOn(papersApi, "paper").mockResolvedValue(clips({ practice_count: 3, answered_count: 0 }));
    page("/tests/paper/test-paper");
    expect(await screen.findByText("Mark at least one example as test.")).toBeVisible();
    expect(screen.getByText(/^3 for practice/)).toBeVisible();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("offers the test once every text is there, and texts can still be corrected", async () => {
    const user = userEvent.setup();
    vi.spyOn(papersApi, "paper").mockResolvedValue(clips({ has_key: true, answered_count: 3, grading: { ...nobody, program: true } }));
    page("/tests/paper/test-paper");
    expect(await screen.findByText("3 of 3 have a correct text")).toBeVisible();
    expect(screen.getByRole("link", { name: /Test AIs with it/ })).toHaveAttribute("href", "/evaluations/new?paper=test-paper");
    await user.click(screen.getByRole("button", { name: "Correct the texts" }));
    expect(screen.getByRole("form", { name: "Correct the texts" })).toBeVisible();
  });

  it("tells other people, and the page for starting a test, that texts are missing", async () => {
    vi.spyOn(papersApi, "paper").mockResolvedValue(clips({ owned: false, can_manage: false, access: "public", questions: [{ id: "1", input: "a.mp3", file: "a.mp3", set: "test" }] }));
    const first = page("/tests/paper/test-paper");
    expect(await screen.findByText("Correct texts are missing")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Add correct texts" })).not.toBeInTheDocument();
    expect(screen.queryByText("No correct text yet")).not.toBeInTheDocument();
    first.unmount();
    vi.spyOn(papersApi, "list").mockResolvedValue([clips()]);
    page("/evaluations/new?paper=test-paper");
    expect(await screen.findByRole("alert")).toHaveTextContent("Correct texts are missing");
  });
});

describe("Let the AIs answer", () => {
  beforeEach(() => { vi.spyOn(contributionsApi, "payer").mockResolvedValue({ source: "credits", budget: 0, personal_spent: 0 }); });
  const test = { ...evaluationFixture, methods: ["human", "ai"], model_ids: ["test/one", "test/two"], judge_model_ids: ["test/judge"], rubric: "Correct.", dataset_case_count: 10 } as ManagedEvaluation;
  const show = () => render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <LetAIsAnswer evaluation={test} onSettings={vi.fn()} />
    </QueryClientProvider>,
  );

  it("shows the highest cost before the button spends anything, and asks for every answer", async () => {
    const user = userEvent.setup();
    vi.spyOn(contributionsApi, "runs").mockResolvedValue([]);
    vi.spyOn(contributionsApi, "estimateRun").mockResolvedValue({ estimated_candidate_cost_usd: 0.3, estimated_judge_cost_usd: 0.013 } as never);
    const run = vi.spyOn(contributionsApi, "createRun").mockResolvedValue({ id: "run", status: "queued" } as never);
    show();
    const button = screen.getByRole("button", { name: "Let the AIs answer" });
    expect(button).toBeDisabled();
    expect(await screen.findByText(/^At most \$0\.32/)).toBeVisible();
    await user.click(button);
    await waitFor(() => expect(run).toHaveBeenCalledOnce());
    expect(run.mock.calls[0][1]).toMatchObject({ budget_usd: 0.32, max_pairs: 10, generate_all_answers: true, request_id: expect.any(String) });
  });

  it("asks for a usual amount, not for the longest answers there can be", async () => {
    const user = userEvent.setup();
    vi.spyOn(contributionsApi, "runs").mockResolvedValue([]);
    // 100 comparisons: the ceiling counts 192,000 tokens of answers in each.
    vi.spyOn(contributionsApi, "estimateRun").mockResolvedValue({
      estimated_candidate_cost_usd: 0.5, estimated_judge_cost_usd: 20, estimated_total_usd: 20.5, total_pairs: 100,
      prices: { "test/judge": { input: "0.000001", output: "0.000004" } },
      generation_settings: { answer_max_characters: 16000, judges: { max_tokens: 2048 } },
    } as never);
    const run = vi.spyOn(contributionsApi, "createRun").mockResolvedValue({ id: "run", status: "queued" } as never);
    show();
    expect(await screen.findByText("At most $0.94 This site pays.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Let the AIs answer" }));
    await waitFor(() => expect(run.mock.calls[0]?.[1].budget_usd).toBe(0.94));
  });

  it("says when the person's own account pays, and keeps to its limit", async () => {
    vi.mocked(contributionsApi.payer).mockResolvedValue({ source: "personal", budget: 8, personal_spent: 1 });
    vi.spyOn(contributionsApi, "runs").mockResolvedValue([]);
    vi.spyOn(contributionsApi, "estimateRun").mockResolvedValue({ estimated_candidate_cost_usd: 9, estimated_judge_cost_usd: 1 } as never);
    show();
    expect(await screen.findByText("At most $7.00 Your account pays.")).toBeVisible();
  });

  it("reloads the test when the run ends, and offers no second paid run", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const reload = vi.spyOn(client, "invalidateQueries");
    const runs = vi.spyOn(contributionsApi, "runs").mockResolvedValue([{ id: "run", status: "running", answer_count: 20, expected_answers: 20, completed_pairs: 9, total_pairs: 10 }] as never);
    render(<QueryClientProvider client={client}><LetAIsAnswer evaluation={test} onSettings={vi.fn()} /></QueryClientProvider>);
    expect(await screen.findByRole("status")).toHaveTextContent("The AI judge is grading: 9 of 10 comparisons.");
    runs.mockResolvedValue([{ id: "run", status: "completed", answer_count: 20, expected_answers: 20 }] as never);
    await client.refetchQueries({ queryKey: ["platform", "studioRuns"] });
    await waitFor(() => expect(reload).toHaveBeenCalledWith({ queryKey: expect.arrayContaining(["studioEvaluation", test.id]) }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Let the AIs answer" })).not.toBeInTheDocument();
  });

  it("shows how far the AIs are, and says so when they stopped", async () => {
    vi.spyOn(contributionsApi, "runs").mockResolvedValue([{ id: "run", status: "running", answer_count: 4, expected_answers: 20 }] as never);
    const { unmount } = show();
    expect(await screen.findByRole("status")).toHaveTextContent("The AIs are answering: 4 of 20 answers.");
    expect(screen.queryByRole("button", { name: "Let the AIs answer" })).not.toBeInTheDocument();
    unmount();
    vi.mocked(contributionsApi.runs).mockResolvedValue([{ id: "run", status: "failed", error: "The provider did not answer." }] as never);
    vi.spyOn(contributionsApi, "estimateRun").mockResolvedValue({ estimated_candidate_cost_usd: 0.1, estimated_judge_cost_usd: 0 } as never);
    show();
    expect(await screen.findByRole("alert")).toHaveTextContent("The AIs stopped before the end. The provider did not answer.");
    expect(within(document.body).getByRole("button", { name: "Try again" })).toBeVisible();
  });
});
