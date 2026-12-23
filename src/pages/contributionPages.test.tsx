import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import Resources from "./Resources";
import Support from "./Support";
import Studio from "./Studio";
import EvaluationSetupForm from "../components/studio/EvaluationSetupForm";
import TestCasesPanel from "../components/studio/TestCasesPanel";
import { contributionsApi } from "../api/contributions";
import { papersApi } from "../api/papers";
import { platformApi } from "../api/platform";
import { challengeApi } from "../api/challenge";
import type { Scorer } from "../types/challenge";
import type { EvaluationMember, FundingSummary, ManagedEvaluation, ResourceEntry } from "../types/contributions";
import { evaluationFixture, optionsFixture, paperFixture } from "../test/platformFixtures";

const auth = vi.hoisted(() => ({
  isAuthenticated: false, isLoading: false,
  currentUser: { id: "test-user", email: "test@example.org" },
  login: vi.fn(), getToken: vi.fn(), logout: vi.fn(), error: null,
}));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => auth }));
vi.mock("../hooks/useUsers", () => ({ useCurrentUser: () => ({ data: { data: { role: "user", username: "test-owner" } }, isLoading: false }) }));

const managed: ManagedEvaluation = {
  ...evaluationFixture, status: "draft", can_manage: true,
  methods: ["human"], model_ids: ["test/alpha", "test/beta"],
  judge_model_ids: [], reference_mode: "blind", prompt: "Answer carefully.", dataset_version: 1,
};
const resources: ResourceEntry[] = [
  { id: "guide", name: "GEPA guide", category: "guides", description: "Improve a prompt using held-out evaluations.", url: "https://example.org/gepa", languages: ["English"], tags: ["optimization"] },
  { id: "project", name: "Theravāda translation project", category: "projects", description: "Translation and editorial resources.", url: "https://example.org/project", languages: ["Pāli", "English"], tags: ["Theravāda"] },
  { id: "unsafe", name: "Unlinked test resource", category: "tools", description: "Synthetic unsafe-link fixture.", url: "javascript:alert(1)", languages: [], tags: [] },
];
const funding: FundingSummary = {
  partners: [{ name: "Test sponsor", role: "Inference support", monthly_commitment_usd: 100 }],
  budget: { remaining_usd: null, spent_usd: null, reset_at: null, updated_at: null, source: null, status: "unknown" },
  funding_url: null,
};
// The create form asks one thing per step; open the step a field is on.
const goToStep = (user: ReturnType<typeof userEvent.setup>, step: number) =>
  user.click(screen.getByRole("button", { name: new RegExp(`^Step ${step} of 5`) }));

// Step 3's own search, in its "Find them yourself" tab.
const findSearch = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole("tab", { name: /Find them yourself/ }));
  return screen.findByRole("combobox", { name: "Type the name of an AI" });
};

function page(children: ReactNode, route = "/") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}>{children}</MemoryRouter></QueryClientProvider>);
}
function blobText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsText(blob);
  });
}

beforeEach(() => {
  auth.isAuthenticated = false;
  auth.getToken.mockResolvedValue("synthetic-test-token");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network call in test")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
  vi.spyOn(contributionsApi, "resources").mockResolvedValue({ items: resources });
  vi.spyOn(contributionsApi, "resourceSuggestions").mockResolvedValue([]);
  vi.spyOn(contributionsApi, "support").mockResolvedValue(funding);
  vi.spyOn(contributionsApi, "publicModelUsage").mockResolvedValue({});
  vi.spyOn(contributionsApi, "packages").mockResolvedValue([]);
  vi.spyOn(contributionsApi, "harnesses").mockResolvedValue(["direct-v1"]);
  vi.spyOn(contributionsApi, "availableModels").mockResolvedValue({ models:
    ["test/alpha", "test/beta", "example/claude", "example/gemini"].map(id => ({
      id, name:id, provider:"OpenRouter", released_at:"2026-01-01", prompt_price_per_million:"1", completion_price_per_million:"2"
    })) });
  vi.spyOn(contributionsApi, "contributions").mockResolvedValue([]);
  vi.spyOn(contributionsApi, "versions").mockResolvedValue([]);
  vi.spyOn(contributionsApi, "evaluationPage").mockResolvedValue({ items: [], total: 0 });
});

describe("resources", () => {
  it("uses a searchable flat directory with direct links and safe URL handling", async () => {
    const user = userEvent.setup();
    page(<Resources />, "/resources");
    expect(await screen.findByRole("link", { name: /Theravāda translation project/ })).toHaveAttribute("href", "https://example.org/project");
    expect(screen.queryByRole("link", { name: "Unlinked test resource" })).not.toBeInTheDocument();
    // Guides and workflows are under What works, and Resources says so.
    expect(screen.queryByRole("link", { name: /GEPA guide/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Workflows and guides are now under What works" })).toHaveAttribute("href", "/what-works");
    await user.type(screen.getByRole("searchbox", { name: "Search resources" }), "Theravada Pali");
    expect(screen.getByRole("link", { name: /Theravāda translation project/ })).toBeInTheDocument();
  });
  it("lists guides under What works, with the note that BuddhistAI has not tested them", async () => {
    const user = userEvent.setup();
    page(<Resources mode="whatWorks" />, "/what-works");
    expect(await screen.findByRole("link", { name: /GEPA guide/ })).toHaveAttribute("href", "https://example.org/gepa");
    expect(screen.queryByRole("link", { name: /Theravāda translation project/ })).not.toBeInTheDocument();
    expect(screen.getByText("Shared by community members. BuddhistAI does not check that the results are right.")).toBeVisible();
    await user.type(screen.getByRole("searchbox", { name: "Search posts" }), "optimization");
    expect(screen.getByRole("link", { name: /GEPA guide/ })).toBeInTheDocument();
  });
  it("requires sign-in for suggestions without blocking browsing", async () => {
    const user = userEvent.setup();
    page(<Resources />, "/resources?suggest=1");
    expect(await screen.findByText("Sign in to suggest a resource")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Theravāda translation project/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(auth.login).toHaveBeenCalledWith(false);
  });
  it("submits a resource for review and does not invent an approved listing", async () => {
    auth.isAuthenticated = true;
    const create = vi.spyOn(contributionsApi, "suggestResource").mockResolvedValue({ id: "suggestion", status: "pending", name: "A useful guide", url: "https://example.org/new", category: "guides", description: "A practical guide to testing.", languages: [], tags: [] });
    const user = userEvent.setup();
    page(<Resources />, "/resources?suggest=1");
    await user.type(screen.getByLabelText("Name"), "A useful guide");
    await user.type(screen.getByLabelText("Website or repository"), "https://example.org/new");
    await user.selectOptions(screen.getByLabelText("Category"), "guides");
    await user.type(screen.getByLabelText("What does it help people do?"), "A practical guide to testing.");
    await user.click(screen.getByRole("button", { name: "Submit for review" }));
    expect(await screen.findByText("Your resource suggestion has been submitted for review.")).toBeInTheDocument();
    expect(create).toHaveBeenCalledOnce();
    expect(create.mock.calls[0][0]).toEqual(expect.objectContaining({ category: "guides", url: "https://example.org/new" }));
    expect(screen.queryByRole("link", { name: "A useful guide" })).not.toBeInTheDocument();
  });
});

describe("funding", () => {
  it("does not present recurring commitments as the available balance", async () => {
    page(<Support />, "/support");
    expect((await screen.findAllByText("Not reported")).length).toBeGreaterThan(0);
    expect(screen.getByText("Available balance")).toBeVisible();
    expect(screen.getByText("Test sponsor")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Donors" })).not.toBeInTheDocument();
  });
  it("lists approved donor names, as the Give form promises", async () => {
    vi.spyOn(contributionsApi, "support").mockResolvedValue({ ...funding, supporters: [{ name: "Synthetic donor" }] });
    page(<Support />, "/support");
    expect(await screen.findByRole("heading", { name: "Donors" })).toBeVisible();
    expect(screen.getByText("Synthetic donor")).toBeVisible();
  });
  it("records an offer once and clearly distinguishes it from a payment", async () => {
    auth.isAuthenticated = true;
    const pledge = vi.spyOn(contributionsApi, "pledge").mockResolvedValue({ id: "offer", amount_usd: 25, frequency: "monthly", status: "recorded" });
    const user = userEvent.setup();
    page(<Support />, "/support?contribute=1");
    await user.clear(screen.getByLabelText("Amount (USD)"));
    await user.type(screen.getByLabelText("Amount (USD)"), "25");
    await user.clear(screen.getByLabelText("Contact email"));
    await user.type(screen.getByLabelText("Contact email"), "test@example.org");
    await user.click(screen.getByRole("button", { name: "Record contribution interest" }));
    expect(await screen.findByText(/No payment has been taken/)).toBeInTheDocument();
    expect(pledge).toHaveBeenCalledOnce();
    expect(pledge.mock.calls[0][0]).toEqual(expect.objectContaining({ amount_usd: 25, frequency: "monthly" }));
  });
});

describe("Your tests", () => {
  it("offers a test and a prompt check, and keeps questions on the papers page, without fetching a signed-out user's tests", async () => {
    page(<Studio />, "/studio");
    expect(await screen.findByText("Sign in to start a test")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Start a test" })).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Test a prompt or skill/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Contribute questions or examples/ })).not.toBeInTheDocument();
    expect(contributionsApi.evaluationPage).not.toHaveBeenCalled();
  });
  it.each(["public", "team"] as const)("keeps same-language Q&A results public with %s voting access", async (participant_access) => {
    auth.isAuthenticated = true;
    const save = vi.spyOn(contributionsApi, "createEvaluation").mockResolvedValue(managed);
    const onSaved = vi.fn();
    const user = userEvent.setup();
    page(<EvaluationSetupForm preset={new URLSearchParams("task=question_answer&input_language=en&output_language=same")} onSaved={onSaved} />);
    await user.type(screen.getByLabelText("Test name"), "Buddhist knowledge");
    await goToStep(user, 5);
    const access = screen.getByRole("combobox", { name: "Who can grade" });
    expect(within(access).getByRole("option", { name: "Everyone who is signed in" })).toBeInTheDocument();
    expect(within(access).getByRole("option", { name: "Assigned graders only" })).toBeInTheDocument();
    await user.selectOptions(access, participant_access);
    expect(screen.getByText("Everyone can see this test, its progress and its results once it starts.")).toBeVisible();
    expect(screen.queryByRole("combobox", { name: /results|visibility/i })).not.toBeInTheDocument();
    if (participant_access === "team") {
      expect(screen.getByText(/After saving, add people by username or email in Graders/)).toBeVisible();
    } else {
      expect(screen.queryByText(/After saving, add people/)).not.toBeInTheDocument();
    }
    await user.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ input_language: "en", output_language: "en", methods: ["human"], participant_access, result_visibility: "public" }));
    expect(onSaved).toHaveBeenCalledWith(managed);
  });
  it("preserves selected models and voting access when saving a draft into question upload", async () => {
    auth.isAuthenticated = true;
    let saved = managed;
    const create = vi.spyOn(contributionsApi, "createEvaluation").mockImplementation(async (draft) => {
      saved = { ...managed, ...draft };
      return saved;
    });
    vi.spyOn(contributionsApi, "evaluation").mockImplementation(async () => saved);
    const publish = vi.spyOn(contributionsApi, "publishEvaluation").mockResolvedValue({ ...managed, status: "published" });
    const add = vi.spyOn(contributionsApi, "addContribution").mockResolvedValue({
      id: "uploaded-cases", evaluation_id: managed.id, status: "pending", created_at: "2026-01-01T00:00:00Z",
    });
    const user = userEvent.setup();
    vi.spyOn(papersApi, "list").mockResolvedValue([paperFixture({ owned: true })]);
    page(<Studio />, "/studio?action=create&source=skill&paper=test-paper&tag=Madhyamaka");
    await user.click(await screen.findByRole("button", { name: "Next" }));
    const picker = await findSearch(user);
    await user.type(picker, "test/alpha{Enter}");
    await user.type(picker, "test/beta{Enter}");
    await user.clear(screen.getByLabelText("Prompt"));
    await user.type(screen.getByLabelText("Prompt"), "Answer in English and keep Buddhist terms precise.");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.clear(screen.getByLabelText("Test name"));
    await user.type(screen.getByLabelText("Test name"), "Shared Buddhist questions");
    await user.selectOptions(screen.getByRole("combobox", { name: "Who can grade" }), "team");
    await user.click(screen.getByRole("button", { name: "Save draft" }));

    expect(await screen.findByText(/Saved. Nothing has started yet/)).toBeVisible();
    await user.click(await screen.findByRole("button", { name: /^Questions/ }));
    expect(await screen.findByRole("heading", { name: "Questions" })).toBeVisible();
    expect(screen.getByRole("button", { name: /^Questions/ })).toHaveAttribute("aria-current", "page");

    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      paper_id: "test-paper", name: "Shared Buddhist questions", input_language: "en", output_language: "en", tags: ["Madhyamaka"],
      model_ids: ["test/alpha", "test/beta"], methods: ["human"],
      participant_access: "team", result_visibility: "public",
      prompt: "Answer in English and keep Buddhist terms precise.",
    }));
    expect(publish).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Upload questions" }));
    const contents = '{"id":"synthetic-case","input":"Explain this synthetic test question."}\n';
    const file = new File([contents], "synthetic-questions.jsonl", { type: "application/x-ndjson" });
    await user.upload(screen.getByLabelText("Questions file"), file);
    await user.click(screen.getByRole("button", { name: "Submit for review" }));
    await waitFor(() => expect(add).toHaveBeenCalledOnce());
    expect(add.mock.calls[0][0]).toBe(managed.id);
    expect(await blobText(add.mock.calls[0][1].get("file") as Blob)).toBe(contents);
    expect(await screen.findByText("Your contribution has been submitted for review.")).toBeVisible();
    expect(publish).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByLabelText("Test name")).toHaveValue("Shared Buddhist questions");
    expect(screen.getByRole("combobox", { name: "Who can grade" })).toHaveValue("team");
    expect(screen.getAllByRole("article").map(card => card.getAttribute("aria-label"))).toEqual(expect.arrayContaining(["test/alpha", "test/beta"]));
  });
  it.each([["test-owner", true], ["someone-else", false]])("shows funding to the owner only (published by %s)", async (publisher, shown) => {
    auth.isAuthenticated = true;
    vi.spyOn(contributionsApi, "evaluation").mockResolvedValue({ ...managed, publisher });
    const request = vi.fn(async (url: RequestInfo | URL) => new Response(JSON.stringify(
      String(url).includes("/funding/evaluation/")
        ? { teams: [], source: "credits", budget: 0, remaining: 0, sponsored_usd: 0, personal_spent: 0, credits_usd: 0 }
        : { remaining: 20, requested: false, key: null, providers: [], models: [], active: false, favorites: [], usage: {} },
    ), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", request);
    page(<Studio />, `/studio?evaluation=${managed.id}&action=manage`);
    expect(await screen.findByLabelText("Test name")).toBeVisible();
    if (shown) {
      expect(await screen.findByRole("heading", { name: "Funding for this test" })).toBeVisible();
    } else {
      expect(screen.queryByRole("heading", { name: "Funding for this test" })).not.toBeInTheDocument();
      expect(request.mock.calls.some(([url]) => String(url).includes("/funding/evaluation/"))).toBe(false);
    }
  });
  it("tells the description once, under Overview, with the details below it", async () => {
    auth.isAuthenticated = true;
    const description = "Exam questions from Gomang College, checked by its teachers.";
    vi.spyOn(contributionsApi, "evaluation").mockResolvedValue({ ...managed, status: "published", description });
    page(<Studio />, `/studio?evaluation=${managed.id}`);
    const about = await screen.findByRole("region", { name: "About this test" });
    expect(within(about).getByText(description)).toBeVisible();
    expect(screen.getAllByText(description)).toHaveLength(1);
    const details = screen.getByRole("region", { name: "Details" });
    expect(about.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(details).getByText("How AIs are compared")).toBeVisible();
    expect(within(details).getByText("Human grading")).toBeVisible();
  });
  it("requires current setup edits to be saved before publishing or switching sections", async () => {
    auth.isAuthenticated = true;
    let current = managed;
    vi.spyOn(contributionsApi, "evaluation").mockImplementation(async () => current);
    const save = vi.spyOn(contributionsApi, "updateEvaluation").mockImplementation(async (_id, draft) => {
      current = { ...current, ...draft };
      return current;
    });
    const publish = vi.spyOn(contributionsApi, "publishEvaluation").mockImplementation(async () => {
      current = { ...current, status: "published" };
      return current;
    });
    const user = userEvent.setup();
    page(<Studio />, `/studio?evaluation=${managed.id}&action=manage`);
    expect(await screen.findByRole("button", { name: "Start the test" })).toBeEnabled();
    await user.clear(screen.getByLabelText("Test name"));
    await user.type(screen.getByLabelText("Test name"), "Revised translation test");
    expect(screen.queryByRole("button", { name: "Start the test" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Graders" })).toBeDisabled();
    expect(publish).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Save setup changes" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    expect(save.mock.calls[0][1]).toEqual(expect.objectContaining({ name: "Revised translation test" }));
    await user.click(await screen.findByRole("button", { name: "Start the test" }));
    await waitFor(() => expect(publish).toHaveBeenCalledOnce());
    expect(screen.getByRole("button", { name: "Graders" })).toBeEnabled();
  });
  it("saves the scoring method with the draft, then attaches the files with it and locks it", async () => {
    auth.isAuthenticated = true;
    const percent = { style: "percent", decimals: 2 } as Scorer["display_format"];
    vi.spyOn(challengeApi, "getScorers").mockResolvedValue([
      { name: "cer", label: "Character Error Rate (CER)", direction: "lower_is_better", display_format: percent, public_summary: [],
        parameter_schema: { properties: { language: { type: "string", default: "bo" } } } },
      { name: "span_f1", label: "Span IoU F1", direction: "higher_is_better", display_format: percent, public_summary: [],
        parameter_schema: { properties: { iou_threshold: { type: "number", default: 0.5, maximum: 1 } } } },
    ]);
    vi.spyOn(challengeApi, "getCategories").mockResolvedValue({ data: [{ id: "ocr", name: "OCR" }] } as Awaited<ReturnType<typeof challengeApi.getCategories>>);
    let saved: ManagedEvaluation = { ...managed, methods: ["script"], model_ids: [], prompt: null, benchmark_id: null, arena_id: null, scorer: null };
    vi.spyOn(contributionsApi, "evaluation").mockImplementation(async () => saved);
    const update = vi.spyOn(contributionsApi, "updateEvaluation").mockImplementation(async (_id, draft) => (saved = { ...saved, ...draft } as ManagedEvaluation));
    const attach = vi.spyOn(contributionsApi, "attachBenchmark").mockImplementation(async () => (saved = { ...saved, benchmark_id: "benchmark" }));
    const user = userEvent.setup();
    page(<Studio />, `/studio?evaluation=${managed.id}&action=manage`);

    const method = await screen.findByRole("combobox", { name: "Scoring method" });
    const attachButton = await screen.findByRole("button", { name: "Attach scoring benchmark" });
    expect(attachButton).toBeDisabled();
    expect(screen.getByText("Choose a scoring method, then attach the scoring files.")).toBeVisible();
    await user.selectOptions(method, "span_f1");
    expect(screen.getByText("Higher scores rank higher.")).toBeVisible();
    const threshold = screen.getByLabelText("iou threshold");
    expect(threshold).toHaveValue(0.5);
    await user.clear(threshold);
    await user.type(threshold, "0.75");
    expect(screen.getByText("Save your setup changes before attaching files.")).toBeVisible();
    expect(attachButton).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(update).toHaveBeenCalledOnce());
    expect(update.mock.calls[0][1]).toMatchObject({ methods: ["script"], scorer: { name: "span_f1", params: { iou_threshold: 0.75 } } });
    await waitFor(() => expect(attachButton).toBeEnabled());

    await user.selectOptions(screen.getByLabelText("Benchmark category"), "ocr");
    await user.upload(screen.getByLabelText("Test inputs (JSONL)"), new File(["{}"], "inputs.jsonl"));
    await user.upload(screen.getByLabelText("Reference answers (JSONL)"), new File(["{}"], "references.jsonl"));
    await user.click(attachButton);
    await waitFor(() => expect(attach).toHaveBeenCalledOnce());
    const sent = attach.mock.calls[0][1];
    expect(sent.get("scorer_name")).toBe("span_f1");
    expect(JSON.parse(String(sent.get("scorer_params")))).toEqual({ iou_threshold: 0.75 });
    expect(await screen.findByText("The answers sent in are graded with Span IoU F1.")).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Scoring method" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Open for answers" })).toBeEnabled();
  });
  it("uses the accepted dataset count for evaluations without arena questions", async () => {
    auth.isAuthenticated = true;
    vi.mocked(contributionsApi.evaluationPage).mockResolvedValue({ items: [{ ...managed, task: "question_answer", input_language: "en", output_language: "en", question_count: 0, dataset_case_count: 50 }], total: 1 });
    page(<Studio />, "/studio");
    expect(await screen.findByText(/· 50 questions$/)).toBeInTheDocument();
    expect(screen.queryByText(/English → English/)).not.toBeInTheDocument();
  });
  it("submits a multiline question and its private reference as one JSONL case", async () => {
    auth.isAuthenticated = true;
    const add = vi.spyOn(contributionsApi, "addContribution").mockResolvedValue({ id: "case", evaluation_id: managed.id, status: "pending", created_at: "2026-01-01T00:00:00Z" });
    const user = userEvent.setup();
    page(<TestCasesPanel evaluation={managed} />);
    await user.type(screen.getByLabelText("Input or question"), "First part\nSecond part");
    await user.type(screen.getByLabelText("Reference answer (optional)"), "Source human answer");
    await user.click(screen.getByRole("button", { name: "Submit for review" }));
    await waitFor(() => expect(add).toHaveBeenCalledOnce());
    const form = add.mock.calls[0][1];
    const text = await blobText(form.get("file") as Blob);
    expect(text.trim().split("\n")).toHaveLength(1);
    expect(JSON.parse(text)).toEqual(expect.objectContaining({ input: "First part\nSecond part", reference: "Source human answer" }));
    expect(await screen.findByText("Your contribution has been submitted for review.")).toBeInTheDocument();
  });
  it("does not offer a contribution form to a nonmember of a team test", async () => {
    page(<TestCasesPanel evaluation={{ ...managed, can_manage: false, can_participate: false, participant_access: "team" }} />);
    expect(await screen.findByText(/Contributions are limited to this test’s team/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Input or question")).not.toBeInTheDocument();
  });
});


describe("reviewer assignment", () => {
  const owner: EvaluationMember = { user_id: "test-user", username: "creator", name: "Evaluation creator", role: "owner" };
  const reviewer: EvaluationMember = { user_id: "test-reviewer-user", username: "registered-reviewer", name: "Registered reviewer", email: "reviewer@example.org", role: "grader" };
  const assignedEvaluation: ManagedEvaluation = { ...managed, status: "published", participant_access: "team", result_visibility: "public" };

  it("assigns and removes an existing reviewer without claiming to send an invitation", async () => {
    auth.isAuthenticated = true;
    let members = [owner];
    vi.spyOn(contributionsApi, "evaluation").mockResolvedValue(assignedEvaluation);
    vi.spyOn(contributionsApi, "members").mockImplementation(async () => members);
    const add = vi.spyOn(contributionsApi, "addMember").mockImplementation(async () => {
      members = [...members, reviewer];
      return { items: members };
    });
    const remove = vi.spyOn(contributionsApi, "removeMember").mockImplementation(async (_id, userId) => {
      members = members.filter((member) => member.user_id !== userId);
    });
    const user = userEvent.setup();
    page(<Studio />, `/studio?evaluation=${managed.id}&action=team`);
    expect(await screen.findByRole("heading", { name: "Assign graders" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Graders" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByText(/who has already signed in to Buddhist AI/)).toBeVisible();
    expect(screen.getByText("Test and results: public", { exact: true })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Remove creator" })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Username or email"), "  reviewer@example.org  ");
    await user.click(screen.getByRole("button", { name: "Assign grader" }));
    expect(await screen.findByText("Grader assigned. Share the test link with them.")).toBeVisible();
    expect(await screen.findByText("Registered reviewer", { exact: true })).toBeVisible();
    expect(add).toHaveBeenCalledWith(managed.id, "reviewer@example.org");
    expect(add).toHaveBeenCalledOnce();
    expect(screen.getByLabelText("Username or email")).toHaveValue("");
    expect(screen.queryByText(/invitation sent|email sent|invited by email/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove registered-reviewer" }));
    expect(await screen.findByText("Grader removed.")).toBeVisible();
    await waitFor(() => expect(screen.queryByText("Registered reviewer", { exact: true })).not.toBeInTheDocument());
    expect(remove).toHaveBeenCalledWith(managed.id, reviewer.user_id);
    expect(remove).toHaveBeenCalledOnce();
    expect(screen.getByText("Evaluation creator", { exact: true })).toBeVisible();
    expect(screen.getByText("Test and results: public", { exact: true })).toBeVisible();
  });

  it("shows a registration error without inventing an assigned reviewer", async () => {
    auth.isAuthenticated = true;
    vi.spyOn(contributionsApi, "evaluation").mockResolvedValue(assignedEvaluation);
    vi.spyOn(contributionsApi, "members").mockResolvedValue([owner]);
    const add = vi.spyOn(contributionsApi, "addMember").mockRejectedValue(new Error("No registered user found. Ask them to sign in first."));
    const user = userEvent.setup();
    page(<Studio />, `/studio?evaluation=${managed.id}&action=team`);
    await screen.findByRole("heading", { name: "Assign graders" });
    await user.type(screen.getByLabelText("Username or email"), "unregistered@example.org");
    await user.click(screen.getByRole("button", { name: "Assign grader" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No registered user found. Ask them to sign in first.");
    expect(add).toHaveBeenCalledOnce();
    expect(screen.queryByText("Grader assigned. Share the test link with them.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Username or email")).toHaveValue("unregistered@example.org");
    expect(screen.queryByText(/invitation sent|email sent|invited by email/i)).not.toBeInTheDocument();
  });
});

it("adds raw and skilled participants from one picker and saves the battle names", async () => {
  auth.isAuthenticated = true;
  vi.spyOn(contributionsApi, "packages").mockResolvedValue([
    { id: "a", name: "Translator", digest: "1234567890abcdef", shared: true, provenance: {}, manifest: [] },
    { id: "b", name: "Editor", digest: "abcdef1234567890", shared: false, provenance: {}, manifest: [] },
  ]);
  vi.spyOn(contributionsApi, "availableModels").mockResolvedValue({ models: [
    { id: "example/claude", name: "Claude", provider: "OpenRouter", released_at: "2026-01-01", prompt_price_per_million: "1", completion_price_per_million: "2" },
    { id: "local/model", name: "Local model", provider: "Monlam", released_at: "2026-01-01", prompt_price_per_million: "1", completion_price_per_million: "2" },
  ] });
  const create = vi.spyOn(contributionsApi, "createEvaluation").mockResolvedValue(managed);
  const user = userEvent.setup();
  page(<EvaluationSetupForm onSaved={vi.fn()} />);
  await user.type(screen.getByLabelText("Test name"), "Translations");
  await goToStep(user, 3);
  const picker = await findSearch(user);
  expect(screen.queryByLabelText("Temperature")).toBeNull();
  expect(screen.queryByLabelText("Display name")).toBeNull();
  await user.type(picker, "claude{Enter}");
  await user.type(picker, "claude{Enter}");
  expect(picker).toHaveValue("");
  const save = screen.getByRole("button", { name: "Save draft" });
  await user.click(save);
  expect(await screen.findByText(/each participant needs a different model/i)).toBeVisible();
  expect(create).not.toHaveBeenCalled();
  const skills = () => screen.getAllByRole("combobox", { name: "Skill" });
  await user.selectOptions(skills()[1], "a");
  expect(screen.getByRole("heading", { name: "Claude + Translator" })).toBeVisible();
  await user.type(picker, "local/model{Enter}");
  await user.selectOptions(skills()[2], "a");
  await user.type(picker, "claude{Enter}");
  await user.selectOptions(skills()[3], "b");
  expect(screen.getByRole("heading", { name: "Claude + Editor" })).toBeVisible();
  await user.type(picker, "local/model{Enter}");
  await user.click(screen.getByRole("button", { name: "Remove Local model" }));
  await user.click(save);
  await waitFor(() => expect(create).toHaveBeenCalledOnce());
  expect(create.mock.calls[0][0].configurations?.map(c => [c.model_id, c.package_id, c.name])).toEqual([
    ["example/claude", null, "Claude"],
    ["example/claude", "a", "Claude + Translator"],
    ["local/model", "a", "Local model + Translator"],
    ["example/claude", "b", "Claude + Editor"],
  ]);
});

it("asks one thing per step and opens the step a save problem is in", async () => {
  auth.isAuthenticated = true;
  vi.spyOn(contributionsApi, "packages").mockResolvedValue([]);
  const create = vi.spyOn(contributionsApi, "createEvaluation").mockResolvedValue(managed);
  const user = userEvent.setup();
  page(<EvaluationSetupForm onSaved={vi.fn()} />);
  const current = () => screen.getByRole("button", { current: "step" });
  expect(current()).toHaveAccessibleName(/^Step 1 of 5/);
  // No name yet: Next stays on the first step.
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(current()).toHaveAccessibleName(/^Step 1 of 5/);
  expect(screen.queryByRole("radiogroup", { name: "Types of grading" })).toBeNull();
  await user.type(screen.getByLabelText("Test name"), "Stepwise");
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(current()).toHaveAccessibleName(/^Step 2 of 5/);
  expect(screen.getByRole("radiogroup", { name: "Types of grading" })).toBeVisible();
  // One model is not a comparison: saving from the last step opens the AI step.
  await goToStep(user, 3);
  await user.type(await findSearch(user), "test/alpha{Enter}");
  await goToStep(user, 5);
  expect(screen.getByText("Human grading · 1 AI")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Save draft" }));
  expect(await screen.findByText(/Add a second participant/)).toBeVisible();
  expect(current()).toHaveAccessibleName(/^Step 3 of 5/);
  expect(create).not.toHaveBeenCalled();
});

it("lets the task lead: its languages, judging method, inputs and source", async () => {
  auth.isAuthenticated = true;
  vi.spyOn(contributionsApi, "packages").mockResolvedValue([]);
  vi.spyOn(platformApi, "options").mockResolvedValue({ ...optionsFixture, tasks: ["translation", "summarization", "ocr", "question_answer"].map((id) => ({ id, label: id })) });
  vi.spyOn(challengeApi, "getCategories").mockResolvedValue({ data: [] } as unknown as Awaited<ReturnType<typeof challengeApi.getCategories>>);
  const user = userEvent.setup();
  page(<EvaluationSetupForm onSaved={vi.fn()} />);
  const task = await screen.findByRole("combobox", { name: "Task" });
  await waitFor(() => expect(task).toHaveValue("translation"));
  expect(screen.getByText("AIs translate sentences; graders choose the better translation.")).toBeVisible();
  expect(screen.getByLabelText("From")).toBeVisible();
  expect(screen.getByLabelText("Into")).toBeVisible();
  const method = () => screen.getByRole("radio", { checked: true, hidden: true });
  expect(method()).toHaveAttribute("value", "human");
  // A method the person picks stays when the task changes, while the task can use it.
  await goToStep(user, 2);
  await user.click(screen.getByText("AI grading"));
  await goToStep(user, 1);
  await user.selectOptions(task, "summarization");
  expect(method()).toHaveAttribute("value", "ai");
  // OCR is scored by a script: voters cannot see page images yet.
  await user.selectOptions(task, "ocr");
  expect(screen.getByLabelText("Language on the pages")).toBeVisible();
  expect(screen.queryByLabelText("Into")).toBeNull();
  expect(method()).toHaveAttribute("value", "script");
  await goToStep(user, 2);
  expect(screen.getByRole("radio", { name: /Human grading/ })).toBeDisabled();
  expect(screen.getAllByText("Not available yet")).toHaveLength(2);
  expect(screen.getByText("Recommended")).toBeVisible();
  expect(screen.getByRole("button", { name: /^Step 4 of 5.*Pages$/ })).toBeVisible();
  await goToStep(user, 4);
  expect(screen.getByRole("heading", { name: "Where do these pages come from?" })).toBeVisible();
  // Exam questions keep the school and course fields up front.
  await goToStep(user, 1);
  await user.selectOptions(task, "question_answer");
  expect(method()).toHaveAttribute("value", "human");
  await goToStep(user, 4);
  expect(screen.getByRole("heading", { name: "Where do these questions come from?" })).toBeVisible();
  expect(screen.getByRole("group", { name: "Institution" })).toBeVisible();
});

it("keeps exactly one evaluation tile selected with pointer and keyboard input", async () => {
  auth.isAuthenticated = true;
  vi.spyOn(contributionsApi, "packages").mockResolvedValue([]);
  const user = userEvent.setup();
  page(<EvaluationSetupForm onSaved={vi.fn()} />);
  await goToStep(user, 2);
  const group = within(screen.getByRole("radiogroup", { name: "Types of grading" }));
  const selected = () => group.getByRole("radio", { checked: true });
  expect(selected()).toHaveAttribute("value", "human");
  await user.click(group.getByText("AI grading"));
  expect(selected()).toHaveAttribute("value", "ai");
  await user.click(group.getByText("AI grading"));
  expect(selected()).toHaveAttribute("value", "ai");
  await user.keyboard("{ArrowRight}");
  expect(selected()).toHaveAttribute("value", "script");
  await user.click(group.getByText("Human grading"));
  expect(selected()).toHaveAttribute("value", "human");
});

it("cancels creation without saving and lets the user decline discard", async () => {
  auth.isAuthenticated = true;
  const user = userEvent.setup();
  const create = vi.spyOn(contributionsApi, "createEvaluation");
  const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  vi.spyOn(papersApi, "list").mockResolvedValue([paperFixture({ owned: true })]);
  page(<Studio />, "/studio?action=create&source=skill&paper=test-paper");
  await user.click(await screen.findByRole("button", { name: /^Step 3 of 3/ }));
  await user.clear(screen.getByLabelText("Test name"));
  await user.type(screen.getByLabelText("Test name"), "Not saved");
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByLabelText("Test name")).toHaveValue("Not saved");
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByLabelText("Test name")).toBeNull();
  expect(create).not.toHaveBeenCalled();
  confirm.mockRestore();
});

it("opens an unfinished draft on its next step, with the setup one click away", async () => {
  auth.isAuthenticated = true;
  const user = userEvent.setup();
  vi.spyOn(contributionsApi, "evaluation").mockResolvedValue({ ...managed, model_ids: ["test/alpha"], configurations: undefined });
  page(<Studio />, `/studio?evaluation=${managed.id}`);
  expect(await screen.findByRole("heading", { name: "Finish the setup first" })).toBeVisible();
  expect(screen.getByText(/at least two participants/)).toBeVisible();
  expect(screen.getByRole("button", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  expect(screen.queryByLabelText("Test name")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Continue setup" }));
  expect(await screen.findByLabelText("Test name")).toBeVisible();
  expect(screen.getByRole("button", { name: "Settings" })).toHaveAttribute("aria-current", "page");
});

it("puts sharing the voting link first while people vote", async () => {
  auth.isAuthenticated = true;
  const user = userEvent.setup();
  vi.spyOn(contributionsApi, "evaluation").mockResolvedValue({
    ...managed, status: "published", arena_id: "test-arena", participant_access: "public",
    result_summary: { method: "human", status: "in_progress", evaluated_at: null, date_kind: "last_vote", has_results: true,
      entry_count: 15, case_count: 10, comparison_count: 3, completed_count: null, total_count: null, least_votes: 0, minimum_votes_per_model: 10 },
  });
  page(<Studio />, `/studio?evaluation=${managed.id}`);
  expect(await screen.findByRole("heading", { name: "3 grades so far" })).toBeVisible();
  expect(screen.getByRole("progressbar", { name: "The AI with the fewest grades has 0 of 10" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Copy the link for graders" }));
  expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/arena?arena=test-arena`);
  expect(await screen.findByRole("button", { name: "Link copied" })).toBeVisible();
  expect(screen.getByRole("link", { name: "View results" })).toHaveAttribute("href", `/leaderboards?evaluation=${managed.id}&method=human`);
});

it("names each of my evaluations' next step in Studio", async () => {
  auth.isAuthenticated = true;
  vi.mocked(contributionsApi.evaluationPage).mockResolvedValue({ items: [
    { ...managed, id: "draft-one", name: "Draft study", model_ids: ["test/alpha"], configurations: undefined },
    { ...managed, id: "ready-one", name: "Ready study" },
  ], total: 2 });
  page(<Studio />, "/studio");
  expect(await screen.findByText("Next: finish setup")).toBeVisible();
  expect(screen.getByText("Next: start the test")).toBeVisible();
  expect(screen.getByRole("link", { name: "Continue setup" })).toHaveAttribute("href", "/studio?evaluation=draft-one&action=manage");
  expect(screen.getByRole("link", { name: "Check and start" })).toHaveAttribute("href", "/studio?evaluation=ready-one");
  expect(screen.getByRole("navigation", { name: "More links" })).toBeVisible();
});

it("restores the saved evaluation on cancel and re-enables tabs", async () => {
  auth.isAuthenticated = true;
  const user = userEvent.setup();
  vi.spyOn(contributionsApi, "evaluation").mockResolvedValue(managed);
  const update = vi.spyOn(contributionsApi, "updateEvaluation");
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  page(<Studio />, `/studio?evaluation=${managed.id}&action=manage`);
  await user.type(await screen.findByLabelText("Test name"), " edited");
  expect(screen.getByRole("button", { name: /^Examples/ })).toBeDisabled();
  await user.click(screen.getAllByRole("button", { name: "Cancel" })[0]);
  expect(screen.getByLabelText("Test name")).toHaveValue(managed.name);
  expect(screen.getByRole("button", { name: /^Examples/ })).toBeEnabled();
  expect(update).not.toHaveBeenCalled();
  confirm.mockRestore();
});

it("plans a file upload and saves the questions and participants together", async () => {
  auth.isAuthenticated = true;
  const user = userEvent.setup();
  const preview = vi.spyOn(contributionsApi, "previewQuestions").mockResolvedValue({
    count: 20, input_chars: 480, references: 0, reference_chars: 0,
  });
  const create = vi.spyOn(contributionsApi, "createWithInputs").mockResolvedValue(managed);
  const onSaved = vi.fn();
  page(<EvaluationSetupForm preset={new URLSearchParams("task=question_answer")} onSaved={onSaved} />);
  await user.type(screen.getByLabelText("Test name"), "Planned study");
  await goToStep(user, 3);
  const picker = await findSearch(user);
  for (const id of ["test/alpha", "test/beta", "example/claude", "example/gemini"]) {
    await user.type(picker, id + "{Enter}");
  }
  await goToStep(user, 4);
  const file = new File(["example"], "questions.csv", {type: "text/csv"});
  await user.upload(screen.getByLabelText("Upload questions"), file);
  expect(preview).toHaveBeenCalledWith(file);
  // The estimate sits in the last step, beside the summary.
  await goToStep(user, 5);
  expect(screen.getByText("20 questions")).toBeVisible();
  const plan = within(screen.getByRole("region", {name: "Estimated workload"}));
  expect(await plan.findByText("120")).toBeVisible();
  await user.selectOptions(plan.getByLabelText("Comparison plan"), "coverage");
  expect(plan.getByText("40")).toBeVisible();
  await user.clear(plan.getByLabelText("Graders"));
  await user.type(plan.getByLabelText("Graders"), "4");
  expect(plan.getByText(/10 comparisons and 0.3 hours per grader/)).toBeVisible();
  await user.type(plan.getByLabelText("Hours available per grader"), "0.2");
  expect(plan.getByText(/more review time needed/i)).toBeVisible();
  expect(create).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", {name:"Save draft"}));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(managed));
  expect(create.mock.calls[0][1].get("inputs_file")).toBe(file);
});

it("saves each uploaded file of a segmentation evaluation as one passage", async () => {
  auth.isAuthenticated = true;
  const user = userEvent.setup();
  const create = vi.spyOn(contributionsApi, "createWithInputs").mockResolvedValue(managed);
  page(<EvaluationSetupForm preset={new URLSearchParams("task=segmentation")} onSaved={vi.fn()} />);
  await user.type(screen.getByLabelText("Test name"), "Segmentation study");
  // Segments stay in the passage's own language: no second language to pick.
  expect(screen.getByLabelText("Language")).toHaveValue("bo");
  expect(screen.queryByLabelText("Output language")).toBeNull();
  await goToStep(user, 4);
  const verse = "ཀ་ཁ། །\nག་ང་། །\n\nཅ་ཆ།";
  await user.upload(screen.getByLabelText("Upload passages"), [
    new File([verse], "verse.md"), new File([""], "empty.txt"),
  ]);
  expect(await screen.findByText("empty.txt is empty.")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Save draft" }));
  expect(create).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Clear passages" }));
  await user.upload(screen.getByLabelText("Upload passages"), [
    new File([verse], "verse.md"), new File(["ཇ་ཉ།"], "prose.txt"),
  ]);
  // Also in the review summary of the last step.
  expect((await screen.findAllByText("2 passages"))[0]).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Save draft" }));
  await waitFor(() => expect(create).toHaveBeenCalledOnce());
  const sent = create.mock.calls[0][1].get("inputs_file") as File;
  expect(sent.name).toBe("passages.jsonl");
  expect((await sent.text()).trim().split("\n").map(line => JSON.parse(line))).toEqual([{ input: verse }, { input: "ཇ་ཉ།" }]);
});

it("offers one model search box without filters, most used first", async () => {
  auth.isAuthenticated = true;
  vi.mocked(contributionsApi.availableModels).mockResolvedValue({models:
    ["openai/gpt-oss-20b", "qwen/qwen3-8b", "unknown/test", "deepseek/deepseek-r1", "openai/gpt-oss-120b"]
      .map(id => ({id, name: id, provider:"OpenRouter", released_at:"", prompt_price_per_million:"1", completion_price_per_million:"2"})),
  });
  vi.mocked(contributionsApi.publicModelUsage).mockResolvedValue({
    "qwen/qwen3-8b": 40, "unknown/test": 30, "openai/gpt-oss-20b": 2, "openai/gpt-oss-120b": 5,
  });
  const user = userEvent.setup();
  page(<EvaluationSetupForm onSaved={vi.fn()} />);
  await goToStep(user, 3);
  const search = await findSearch(user);
  for (const name of ["Most used", "Outside China", "Open licenses"])
    expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  expect(screen.queryByText(/Filter and add models in bulk/)).not.toBeInTheDocument();
  expect(screen.queryByRole("combobox", { name: /country|weights|provider/i })).not.toBeInTheDocument();
  await user.click(search);
  await waitFor(() => expect(screen.getAllByRole("option").map(option => option.textContent).slice(0, 3).join(" "))
    .toMatch(/qwen\/qwen3-8b.*unknown\/test.*openai\/gpt-oss-120b/));
  await user.click(screen.getAllByRole("option")[0]);
  expect(screen.getAllByRole("article").map(card => card.getAttribute("aria-label"))).toEqual(["qwen/qwen3-8b"]);
});

it("submits scoring inputs and reference answers on the creation page", async () => {
  auth.isAuthenticated = true;
  vi.spyOn(challengeApi, "getScorers").mockResolvedValue([
    { name: "cer", label: "Character Error Rate (CER)", direction: "lower_is_better",
      display_format: { style: "percent", decimals: 2 } as Scorer["display_format"],
      public_summary: [], parameter_schema: { properties: {} } },
  ]);
  vi.spyOn(challengeApi, "getCategories").mockResolvedValue({ data: [{ id: "ocr", name: "OCR" }] } as Awaited<ReturnType<typeof challengeApi.getCategories>>);
  const save = vi.spyOn(contributionsApi, "createWithInputs").mockResolvedValue(managed);
  const user = userEvent.setup();
  page(<EvaluationSetupForm preset={new URLSearchParams("method=script")} onSaved={vi.fn()} />);
  await user.type(screen.getByLabelText("Test name"), "OCR study");
  await user.selectOptions(await screen.findByLabelText("Scoring method"), "cer");
  await user.selectOptions(screen.getByLabelText("Benchmark category"), "ocr");
  const inputs = new File(["{}"], "inputs.jsonl");
  const answers = new File(["{}"], "answers.jsonl");
  await user.upload(screen.getByLabelText("Inputs (JSONL)"), inputs);
  await user.upload(screen.getByLabelText("Reference answers (JSONL)"), answers);
  await user.click(screen.getByRole("button", {name:"Save draft"}));
  await waitFor(() => expect(save).toHaveBeenCalledOnce());
  expect(save.mock.calls[0][0].scorer?.name).toBe("cer");
  expect(save.mock.calls[0][1].get("ground_truth_file")).toBe(answers);
});

it("lets a creator add a task or return to the previous evaluation task", async () => {
  auth.isAuthenticated = true;
  const user = userEvent.setup();
  page(<EvaluationSetupForm onSaved={vi.fn()} />);
  const menu = screen.getByRole("combobox", { name: "Task" });
  await waitFor(() => expect(menu).toHaveValue("translation"));
  expect(within(menu).getAllByRole("option")).toHaveLength(optionsFixture.tasks.length);
  await user.selectOptions(menu, "question_answer");
  await user.click(screen.getByRole("button", { name: /New task/ }));
  const name = screen.getByRole("textbox", { name: "Name in English" });
  await user.type(name, "translation");
  expect(screen.getByText(/Using the existing task/)).toBeVisible();
  await user.clear(name);
  await user.type(name, "Align Pāli passages");
  expect(screen.getByText(/Save this test to reuse/)).toBeVisible();
  // A name that looks like an existing task's offers that task.
  await user.clear(name);
  await user.type(name, "Knowledge");
  expect(screen.getByText("Similar tasks already exist:")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Use “Buddhist Knowledge”" }));
  expect(screen.getByRole("combobox", { name: "Task" })).toHaveValue("question_answer");
  await user.click(screen.getByRole("button", { name: /New task/ }));
  await user.click(screen.getByRole("button", { name: "Choose existing" }));
  expect(screen.getByRole("combobox", { name: "Task" })).toHaveValue("question_answer");
});

it("opens a blank task field directly from discovery", async () => {
  auth.isAuthenticated = true;
  page(<EvaluationSetupForm preset={new URLSearchParams("new_task=1")} onSaved={vi.fn()} />);
  expect(screen.getByRole("textbox", {name:"Name in English"})).toHaveValue("");
  expect(screen.getByRole("button", {name:"Choose existing"})).toBeVisible();
});

it("adds a new task and tag with their names in each language before saving the test", async () => {
  auth.isAuthenticated = true;
  const user = userEvent.setup();
  const createTerm = vi.spyOn(platformApi, "createTerm").mockImplementation(async (kind, names) => ({
    kind, key: kind === "task" ? "align_pali_passages" : String(names.en), names, existing: false, can_edit: true,
  }));
  const create = vi.spyOn(contributionsApi, "createEvaluation").mockResolvedValue(managed);
  page(<EvaluationSetupForm preset={new URLSearchParams("new_task=1")} onSaved={vi.fn()} />);
  await user.type(screen.getByLabelText("Test name"), "Pāli alignment");
  await user.type(screen.getByRole("textbox", { name: "Name in English" }), "Align Pāli passages");
  await user.click(screen.getByRole("button", { name: /Names in other languages/ }));
  await user.type(screen.getByRole("textbox", { name: "བོད་ཡིག" }), "པཱ་ལིའི་ཚིག་ཚན་སྒྲིག་པ།");
  await user.type(screen.getByRole("textbox", { name: "简体中文" }), "对齐巴利文段落");
  // The other Chinese script is filled in, for the person to check.
  await waitFor(() => expect(screen.getByRole("textbox", { name: "繁體中文" })).toHaveValue("對齊巴利文段落"));
  expect(screen.getByText("Filled in from 简体中文. Please check it.")).toBeVisible();
  await user.click(screen.getByRole("button", { name: /Tradition or topic/ }));
  await user.type(screen.getByRole("searchbox", { name: /Search/ }), "Pāli canon{Enter}");
  expect(screen.getByText("Your new tags")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Save draft" }));
  await waitFor(() => expect(create).toHaveBeenCalledOnce());
  expect(createTerm).toHaveBeenCalledWith("task", { en: "Align Pāli passages", bo: "པཱ་ལིའི་ཚིག་ཚན་སྒྲིག་པ།", "zh-Hans": "对齐巴利文段落", "zh-Hant": "對齊巴利文段落" }, "en");
  expect(createTerm).toHaveBeenCalledWith("tag", { en: "Pāli canon" }, "en");
  expect(create).toHaveBeenCalledWith(expect.objectContaining({ task: "align_pali_passages", tags: ["Pāli canon"] }));
});

it("finds a tag by its name in another language instead of adding a duplicate", async () => {
  auth.isAuthenticated = true;
  const user = userEvent.setup();
  vi.spyOn(platformApi, "options").mockResolvedValue({
    ...optionsFixture,
    tag_terms: { Madhyamaka: { names: { en: "Madhyamaka", bo: "དབུ་མ།", "zh-Hans": "中观", "zh-Hant": "中觀" }, can_edit: false } },
  });
  page(<EvaluationSetupForm onSaved={vi.fn()} />);
  await user.click(screen.getByRole("button", { name: /Tradition or topic/ }));
  await user.type(screen.getByRole("searchbox", { name: /Search/ }), "中观");
  const tags = screen.getByRole("group", { name: /Select/ });
  expect(within(tags).getByRole("button", { name: "Madhyamaka" })).toBeVisible();
  expect(within(tags).queryByRole("button", { name: /Add/ })).not.toBeInTheDocument();
});

it("compares pasted translations with a saved private profile and reuses the personal answer", async () => {
  auth.isAuthenticated = true;
  const user = userEvent.setup();
  const profile = { id: "p", name: "My Claude", base_model: "example/claude", notes: "Private preferences" };
  const study = { id: "c", profile_id: "p", name: profile.name, model: profile.base_model,
    manual: true, total: 1, reviewed: 0, prompt: "Translate", current: { source: "ཆོས་", a: "Dharma", b: "Teaching" } };
  const result = { source: "ཆོས་", personal: "Dharma", raw: "Teaching", outcome: "personal" };
  const request = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith("/personal")) return Response.json({ profiles: [profile], studies: [] });
    if (url.endsWith("/vote")) return Response.json({ ...study, current: null, reviewed: 1,
      scores: { personal: 1, raw: 0, tie: 0, neither: 0 }, results: [result] });
    if (url.endsWith("/comparisons") && init?.method === "POST") {
      expect(init.body).not.toContain(profile.notes);
      expect(JSON.parse(String(init.body)).passages).toEqual([{ source: result.source, personal: result.personal, raw: result.raw }]);
    }
    return Response.json(study);
  });
  vi.stubGlobal("fetch", request);
  page(<Studio />, "/studio?action=personal");
  await user.type(await screen.findByLabelText("Source passages"), result.source);
  await user.type(screen.getByLabelText("Response from My Claude"), result.personal);
  const discard = vi.spyOn(window, "confirm").mockReturnValue(false);
  await user.click(screen.getByRole("button", { name: "New profile" }));
  expect(discard).toHaveBeenCalledWith(expect.stringContaining("Discard"));
  discard.mockRestore();
  expect(screen.getByLabelText("Response from My Claude")).toHaveValue(result.personal);
  await user.type(screen.getByLabelText("Baseline responses"), result.raw);
  await user.click(screen.getByRole("checkbox", { name: /My pasted/ }));
  await user.click(screen.getByRole("button", { name: "Start private comparison" }));
  await user.click(await screen.findByRole("button", { name: "Prefer A" }));
  expect(await screen.findByText(/You preferred My Claude on 1 of 1/)).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Compare another model" }));
  expect(await screen.findByLabelText("Response from My Claude")).toHaveValue(result.personal);
  expect(screen.getByLabelText("Baseline responses")).toHaveValue("");
  expect(request.mock.calls.some(([url]) => url.endsWith("/generate"))).toBe(false);
});

describe("language pickers offer the backend's list", () => {
  const codes = (picker: HTMLElement) =>
    within(picker).getAllByRole<HTMLOptionElement>("option").map((option) => option.value);
  const languages = [
    { code: "bo", label: "Tibetan" },
    { code: "en", label: "English" },
    { code: "pi", label: "Pāli" },
    { code: "bo-classical", label: "bo-classical" },
  ];

  it("in the evaluation form", async () => {
    vi.spyOn(platformApi, "options").mockResolvedValue({ ...optionsFixture, languages });
    page(<EvaluationSetupForm preset={new URLSearchParams("task=other")} onSaved={vi.fn()} />);
    const input = screen.getByLabelText("Input language");
    await within(input).findByRole("option", { name: "Pāli" });
    expect(codes(input)).toEqual(["bo-classical", "en", "pi", "bo"]);
    expect(within(input).getByRole("option", { name: "Classical Tibetan" })).toBeInTheDocument();
    expect(codes(screen.getByLabelText("Output language"))).toEqual(["same", "bo-classical", "en", "pi", "bo"]);
  });

  it("and keep their selection, with a message, when the list cannot be loaded", async () => {
    vi.spyOn(platformApi, "options").mockRejectedValue(new Error("offline"));
    page(<EvaluationSetupForm onSaved={vi.fn()} />);
    expect(await screen.findByText("Could not load the language list.")).toBeVisible();
    expect(screen.getByLabelText("Input language")).toHaveValue("bo");
    expect(screen.getByLabelText("Output language")).toHaveValue("en");
  });
});

describe("model assistant in step 3", () => {
  const reply = (methods: string[]) => ({
    reply: "Here are models with results on similar exams.", choices: [],
    source_details: null,
    suggestion: {
      evidence_tier: "languages" as const,
      contestants: ["test/alpha", "test/beta"].map(model_id => ({
        model_id, name: model_id, provider: "OpenRouter", tag: "top_rated" as const,
        reason: { code: "language_rank" as const, params: { rank: 1, evaluations: 1, samples: 40 } },
        prompt_price_per_million: "1", completion_price_per_million: "2",
      })),
      judges: methods.includes("ai") ? [{
        model_id: "example/claude", name: "example/claude", provider: "OpenRouter", tag: "judge" as const,
        reason: { code: "independent_judge" as const, params: {} },
        prompt_price_per_million: "1", completion_price_per_million: "2",
      }] : [],
    },
  });
  const askAndApply = async (user: ReturnType<typeof userEvent.setup>, source: Record<string, string> = {}) => {
    await goToStep(user, 3);
    expect(screen.getByText(/Your list is empty/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Help me choose" }));
    const form = screen.getByRole("group", { name: "Where do these questions come from?" });
    for (const [label, value] of Object.entries(source)) await user.type(within(form).getByRole("textbox", { name: label }), value);
    await user.click(within(form).getByRole("button", { name: Object.keys(source).length ? "Save and continue" : "Skip" }));
    await user.click(await screen.findByRole("button", { name: "Add to my list" }));
  };

  it("fills models, judges and the question source with AI grading", async () => {
    auth.isAuthenticated = true;
    const ask = vi.spyOn(contributionsApi, "modelAssistant").mockResolvedValue(reply(["ai"]));
    const save = vi.spyOn(contributionsApi, "createEvaluation").mockResolvedValue(managed);
    const user = userEvent.setup();
    page(<EvaluationSetupForm preset={new URLSearchParams("task=question_answer&input_language=en&output_language=same&method=ai")} onSaved={vi.fn()} />);
    await user.type(screen.getByLabelText("Test name"), "Geluk exam");
    await askAndApply(user, { Tradition: "Geluk", Subject: "Madhyamaka" });
    expect(ask.mock.calls[0][0].context).toEqual(expect.objectContaining({ task: "question_answer", input_language: "en", output_language: "en", methods: ["ai"] }));
    expect(screen.getByText(/all AIs follow the same instructions or skill/)).toBeInTheDocument();
    // Your list shows what was added, and the chat stays when you switch tabs.
    const list = screen.getByRole("list", { name: "AIs to compare" });
    expect(within(list).getAllByText("Suggested by the assistant")).toHaveLength(2);
    await user.click(screen.getByRole("tab", { name: /Find them yourself/ }));
    expect(screen.getByRole("combobox", { name: "Type the name of an AI" })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /Get suggestions/ }));
    expect(screen.getByRole("log")).toHaveTextContent("Here are models with results on similar exams.");
    await user.click(screen.getByRole("button", { name: "Give them a skill" }));
    expect(screen.getByRole("button", { name: "Use a skill" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("log")).toHaveTextContent("I switched “Instructions for the AIs” to “Use a skill”");
    await user.click(screen.getByRole("button", { name: "Write instructions" }));
    await goToStep(user, 4);
    expect(screen.getByRole("note")).toHaveTextContent("The model assistant filled in some of these");
    await user.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    expect(save).toHaveBeenCalledWith(expect.objectContaining({
      methods: ["ai"], model_ids: ["test/alpha", "test/beta"], judge_model_ids: ["example/claude"],
      source_details: expect.objectContaining({ tradition: "Geluk", subject: "Madhyamaka" }),
    }));
  });

  it("adds a configuration per model and no judges with human grading", async () => {
    auth.isAuthenticated = true;
    vi.spyOn(contributionsApi, "modelAssistant").mockResolvedValue(reply(["human"]));
    const save = vi.spyOn(contributionsApi, "createEvaluation").mockResolvedValue(managed);
    const user = userEvent.setup();
    page(<EvaluationSetupForm preset={new URLSearchParams("task=question_answer&input_language=en&output_language=same&method=human")} onSaved={vi.fn()} />);
    await user.type(screen.getByLabelText("Test name"), "Human graded");
    await askAndApply(user);
    expect(screen.queryByRole("heading", { name: "AI judges" })).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Judging criteria" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    const draft = save.mock.calls[0][0];
    expect(draft.judge_model_ids).toEqual([]);
    expect(draft.model_ids).toEqual(["test/alpha", "test/beta"]);
    expect(draft.configurations?.map(card => card.model_id)).toEqual(["test/alpha", "test/beta"]);
  });

  it("gives the models a saved skill, with and without it, with human grading", async () => {
    auth.isAuthenticated = true;
    vi.spyOn(contributionsApi, "modelAssistant").mockResolvedValue(reply(["human"]));
    vi.mocked(contributionsApi.packages).mockResolvedValue([
      { id: "tutor", name: "Debate tutor", digest: "1234567890abcdef", shared: false, provenance: {}, manifest: [] },
    ]);
    const save = vi.spyOn(contributionsApi, "createEvaluation").mockResolvedValue(managed);
    const user = userEvent.setup();
    page(<EvaluationSetupForm preset={new URLSearchParams("task=question_answer&input_language=en&output_language=same&method=human")} onSaved={vi.fn()} />);
    await user.type(screen.getByLabelText("Test name"), "With a skill");
    await askAndApply(user);
    expect(screen.getAllByText("Suggested by the assistant")).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Give them a skill" }));
    await user.click(screen.getByRole("button", { name: "Debate tutor" }));
    await user.click(screen.getByRole("button", { name: "Keep both, to compare" }));
    expect(screen.getByRole("log")).toHaveTextContent("2 AIs now use Debate tutor.");
    await user.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    expect(save.mock.calls[0][0].configurations?.map(card => [card.model_id, card.package_id])).toEqual([
      ["test/alpha", null], ["test/alpha", "tutor"], ["test/beta", null], ["test/beta", "tutor"],
    ]);
  });

  it("is not offered with rule-based grading", async () => {
    auth.isAuthenticated = true;
    vi.spyOn(challengeApi, "getScorers").mockResolvedValue([]);
    const user = userEvent.setup();
    page(<EvaluationSetupForm preset={new URLSearchParams("method=script")} onSaved={vi.fn()} />);
    await goToStep(user, 3);
    expect(screen.queryByRole("heading", { name: "Assistant" })).not.toBeInTheDocument();
  });
});
