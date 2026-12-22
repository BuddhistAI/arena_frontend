import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import Landing from "./Landing";
import ReportMistake from "./ReportMistake";
import EvaluationHelp from "./EvaluationHelp";
import GiveForm from "../components/support/GiveForm";
import { communityApi } from "../api/community";
import { contributionsApi } from "../api/contributions";
import { platformApi } from "../api/platform";
import { ArenaRequestError } from "../api/arenaRequest";
import { evaluationFixture, leaderboardFixture, optionsFixture } from "../test/platformFixtures";

const auth = vi.hoisted(() => ({ isAuthenticated: false, isLoading: false, currentUser: null as { id: string } | null, getToken: vi.fn().mockResolvedValue(null), login: vi.fn(), logout: vi.fn(), error: null }));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => auth }));
vi.mock("../hooks/useMyAssignments", () => ({ useMyAssignments: () => ({ known: false, isAdmin: false, assignments: [], toGrade: [], email: null }) }));
vi.mock("../hooks/useUsers", () => ({ useCurrentUser: () => ({ data: undefined, isLoading: false }) }));

function page(children: ReactNode, route = "/") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}>{children}</MemoryRouter></QueryClientProvider>);
}

const support = {
  monthly_budget_usd: 100, reported_budget_usd: 100, partners: [{ name: "Test sponsor", role: "Inference support", monthly_commitment_usd: 100 }],
  donation_url: "https://donate.example.org/test", supporters: [{ name: "Test donor" }],
};

beforeEach(() => {
  window.sessionStorage.clear();
  auth.isAuthenticated = false;
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network call in test")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
  vi.spyOn(platformApi, "discovery").mockResolvedValue({ items: [evaluationFixture], total: 1 });
  vi.spyOn(platformApi, "evaluations").mockResolvedValue({ items: [evaluationFixture], total: 1 });
  vi.spyOn(platformApi, "leaderboard").mockResolvedValue(leaderboardFixture);
  vi.spyOn(platformApi, "samples").mockResolvedValue({ items: [], case_count: 0 });
  vi.spyOn(platformApi, "discoveryTasks").mockResolvedValue({ items: [{ task: "translation", count: 1 }] });
  vi.spyOn(contributionsApi, "support").mockResolvedValue(support as never);
});

describe("Home", () => {
  it("opens with two ways in: the best AI, and testing AIs", async () => {
    page(<Landing />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Find the best AI for Buddhist work.");
    expect(screen.getByRole("link", { name: "Find the best AI" })).toHaveAttribute("href", "/find");
    expect(screen.getAllByRole("link", { name: "Help test AIs" })[0]).toHaveAttribute("href", "/evaluations");
    expect(screen.getByRole("link", { name: "Support the mission" })).toHaveAttribute("href", "#support");
  });

  it("shows a result of the day beside the title, and another one on request", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 22, 12) });
    auth.isAuthenticated = true;
    const stt = { ...evaluationFixture, id: "stt", task: "transcription", input_language: "bo", output_language: "bo" };
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [stt, { ...stt, id: "ocr", task: "ocr", input_language: "", output_language: "" }], total: 2 });
    vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture, method: "script", metric_label: "Character Error Rate (CER)", higher_is_better: false,
      rows: ["Monlam", "OP-Monlam", "Gemini 3.5 transcribe", "Four", "Five", "Six"].map((name, index) => ({ ...leaderboardFixture.rows[2], rank: index + 1, name, model_id: name, score: [0.23, 0.25, 0.62, 0.7, 0.8, 0.9][index] })) });
    page(<Landing />);
    const result = within(screen.getByRole("region", { name: "Result of the day" }));
    const links = [];
    for (let count = 0; count < 2; count++) {
      expect(await result.findByText("Number 1: Monlam")).toBeVisible();
      expect(result.getByText(/^77(?:\.0)?$/)).toBeVisible();
      expect(result.getByText("2.0 more characters right in 100 than number 2")).toBeVisible();
      // The next four; the full ranking has them all.
      expect(result.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
        expect.stringContaining("75"), expect.stringContaining("38"), expect.stringContaining("30"), expect.stringContaining("20")]);
      expect(result.queryByText(/not stated|not recorded/)).not.toBeInTheDocument();
      links.push(result.getByRole("link", { name: "See the full ranking" }).getAttribute("href"));
      await userEvent.click(result.getByRole("button", { name: "Show another result" }));
    }
    expect(links.sort()).toEqual(["/find?task=ocr&input_language=", "/find?task=transcription&input_language=bo"]);
    const more = result.getByRole("button", { name: /Characters right, out of 100/ });
    expect(result.getByText("A small difference can be chance")).not.toBeVisible();
    await userEvent.click(more);
    expect(result.getByText("A small difference can be chance")).toBeVisible();
    // Everyone sees the same: nothing is asked for as the signed-in person.
    expect(vi.mocked(platformApi.leaderboard).mock.calls.every(([, , , signedIn]) => signedIn === false)).toBe(true);
    expect(vi.mocked(platformApi.evaluations).mock.calls.some((call) => call.includes(false))).toBe(true);
    vi.useRealTimers();
  });

  it("names all the AIs that share the best result", async () => {
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [evaluationFixture], total: 1 });
    vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture, rows: leaderboardFixture.rows.map((row, index) => ({ ...row, skill_name: null, score: index < 2 ? 1100 : 900 })) });
    page(<Landing />);
    const result = within(screen.getByRole("region", { name: "Result of the day" }));
    expect(await result.findByText(/^Test model \w+, Test model \w+: same result$/)).toBeVisible();
    expect(result.queryByText(/^Number 1/)).not.toBeInTheDocument();
  });

  it("says in sight that number 1 can be chance", async () => {
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [evaluationFixture], total: 1 });
    vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture, method: "script", metric_label: "Character Error Rate (CER)", higher_is_better: false,
      rows: leaderboardFixture.rows.map((row, index) => ({ ...row, score: [0.2, 0.205, 0.5][index] })) });
    page(<Landing />);
    expect(await within(screen.getByRole("region", { name: "Result of the day" })).findByText(/\(this can be chance\)$/)).toBeVisible();
  });

  it("names the skill that the best AI worked with", async () => {
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [evaluationFixture], total: 1 });
    vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture, rows: leaderboardFixture.rows.map((row, index) => ({ ...row, name: "Same model", skill_name: index ? null : "Sutra skill" })) });
    page(<Landing />);
    expect(await within(screen.getByRole("region", { name: "Result of the day" })).findByText("Number 1: Same model with Sutra skill")).toBeVisible();
  });

  it("leaves out a result that does not load", async () => {
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [evaluationFixture, { ...evaluationFixture, id: "ocr", task: "ocr" }], total: 2 });
    vi.mocked(platformApi.leaderboard).mockImplementation(async (id) => { if (id === "ocr") throw new Error("down"); return leaderboardFixture; });
    page(<Landing />);
    const result = within(screen.getByRole("region", { name: "Result of the day" }));
    expect(await result.findByText(/^Number 1: /, {}, { timeout: 5000 })).toBeVisible();
    expect(result.queryByRole("button", { name: "Show another result" })).not.toBeInTheDocument();
  });

  it("shows only the logo, and no empty cards, when there is no result or no answer", async () => {
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [], total: 0 });
    const { unmount } = page(<Landing />);
    // The logo is decoration: screen readers skip it.
    expect(await screen.findByTestId("home-logo")).toHaveAttribute("alt", "");
    await waitFor(() => expect(screen.queryByRole("region", { name: "Result of the day" })).not.toBeInTheDocument());
    expect(screen.queryByRole("region", { name: "Now on BuddhistAI" })).not.toBeInTheDocument();
    unmount();
    vi.mocked(platformApi.evaluations).mockRejectedValue(new Error("down"));
    page(<Landing />);
    expect(await screen.findByTestId("home-logo")).toBeInTheDocument();
    expect(screen.queryByText(/no result yet$/)).not.toBeInTheDocument();
  });

  it("shows a real question, what is new, and what is missing", async () => {
    const knowledge = { ...evaluationFixture, id: "k", name: "Knowledge test", task: "question_answer", input_language: "en" };
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [knowledge], total: 1 });
    vi.mocked(platformApi.samples).mockResolvedValue({ items: [{ id: "1", input: "What is emptiness?" }], case_count: 50 });
    page(<Landing />);
    const now = within(await screen.findByRole("region", { name: "Now on BuddhistAI" }));
    expect(await now.findByText("What is emptiness?")).toBeVisible();
    expect(now.getByText(/^From a test with 50 questions/)).toBeVisible();
    expect(now.getByRole("link", { name: "See which AIs did best" })).toHaveAttribute("href", expect.stringContaining("evaluation=k"));
    expect(now.getByRole("link", { name: "Knowledge test" })).toBeVisible();
    expect(now.getByText(/^(Buddhist Translation|Image transcription \(OCR\)|Speech transcription \(STT\)): no result yet$/)).toBeVisible();
    expect(now.getByRole("link", { name: "Create a paper" })).toHaveAttribute("href", "/tests/new");
  });

  it("has one tile for each way to take part", () => {
    page(<Landing />);
    const part = within(screen.getByRole("region", { name: "Take part" }));
    expect(part.getAllByRole("link").map((tile) => tile.getAttribute("href"))).toEqual([
      "/evaluate", "/evaluations/new", "/evaluations/help", "/what-works", "/what-works?suggest=1&kind=workflow", "/about#examiners", "/gaps",
    ]);
  });

  it("shows the three steps in order, each with its page, and how many tests have results", async () => {
    page(<Landing />);
    const how = within(screen.getByRole("region", { name: "How it works: three steps" }));
    expect(how.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent))
      .toEqual(["Exam papers for AI", "Test AIs", "Best AI for your work"]);
    expect(how.getAllByRole("link").map((step) => step.getAttribute("href"))).toEqual(["/tests", "/evaluations", "/find"]);
    expect(await how.findByText("1 test has results so far.")).toBeInTheDocument();
  });

  it("offers the three kinds of Buddhist work, and says when one has no result yet", async () => {
    page(<Landing />);
    const work = within(screen.getByRole("region", { name: "Find AI for your Buddhist work" }));
    expect(work.getByRole("link", { name: /^Buddhist Translation/ })).toHaveAttribute("href", "/find?task=translation");
    expect(work.getByRole("link", { name: /^Transcription/ })).toHaveAttribute("href", "/find?task=ocr&task=transcription");
    // Only translation has a result the visitor can see.
    expect(await work.findAllByText("No result yet.")).toHaveLength(2);
    expect(work.getByRole("link", { name: "More tasks" })).toHaveAttribute("href", "/find");
  });

  it("names donors only from the server, lists the sponsors and partners, and links to giving and the budget", async () => {
    page(<Landing />);
    const section = within(screen.getByRole("region", { name: /^Help make authentic Dharma available/ }));
    expect(await section.findByText("Test donor")).toBeVisible();
    const sponsors = within(screen.getByRole("region", { name: "Sponsors and partners" }));
    expect(sponsors.getByRole("link", { name: "Buddha Educational Foundation" })).toHaveAttribute("href", "https://www.budaedu.org/");
    expect(section.getByRole("link", { name: /^Fund AI testing/ })).toHaveAttribute("href", "/support?fund=testing#give");
    expect(section.getByRole("link", { name: "See the reported budget" })).toHaveAttribute("href", "/support#budget");
  });
});

describe("Report an AI mistake", () => {
  async function fill(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("radio", { name: "Buddhist Translation" }));
    await user.type(screen.getByLabelText("Which AI gave the answer? (optional)"), "Test assistant");
    await user.type(screen.getByLabelText("Your question, or the passage you gave"), "Translate this verse.");
    await user.type(screen.getByLabelText("The answer of the AI"), "A wrong translation.");
    await user.type(screen.getByLabelText("What seems wrong, and why?"), "The key term is wrong.");
    await user.click(screen.getByRole("checkbox", { name: /^I may share this text/ }));
  }

  it("sends a report without an account and shows its reference", async () => {
    const send = vi.spyOn(communityApi, "reportMistake").mockResolvedValue({ reference: "R-TEST1", status: "new", created_at: "2026-12-20T00:00:00Z", linked_to_account: false } as never);
    const user = userEvent.setup();
    page(<ReportMistake />, "/report");
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Send report" }));
    expect(await screen.findByRole("heading", { name: "Thank you. Your report is saved." })).toBeVisible();
    expect(screen.getByText(/^Reference: R-TEST1\./)).toBeVisible();
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      task: "translation", ai_name: "Test assistant", question: "Translate this verse.", answer: "A wrong translation.",
      problem: "The key term is wrong.", may_share: true, email: undefined, leave_empty: undefined,
    }), false);
  });

  it("keeps the text when the report is not sent", async () => {
    vi.spyOn(communityApi, "reportMistake").mockRejectedValue(new ArenaRequestError(429, "Too many requests"));
    const user = userEvent.setup();
    page(<ReportMistake />, "/report");
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Send report" }));
    expect(await screen.findByText("Too many reports were sent. Try again later.")).toBeVisible();
    expect(screen.getByLabelText("The answer of the AI")).toHaveValue("A wrong translation.");
  });

  it("does not send without the permission tick", async () => {
    const send = vi.spyOn(communityApi, "reportMistake");
    const user = userEvent.setup();
    page(<ReportMistake />, "/report");
    await fill(user);
    await user.click(screen.getByRole("checkbox", { name: /^I may share this text/ }));
    await user.click(screen.getByRole("button", { name: "Send report" }));
    expect(send).not.toHaveBeenCalled();
  });
});

describe("Get help with a test", () => {
  it("proposes a plan by fixed rules and opens Create a paper with what it knows", async () => {
    const user = userEvent.setup();
    page(<EvaluationHelp />, "/evaluations/help");
    await user.type(await screen.findByLabelText("What do you want to find out?"), "Which AI translates our prayers best?");
    await user.selectOptions(screen.getByLabelText("Task"), "translation");
    await user.click(screen.getByRole("radio", { name: "My own material" }));
    await user.click(screen.getByRole("radio", { name: "Yes" }));
    await user.click(screen.getByRole("radio", { name: "I am not sure" }));
    await user.click(screen.getByRole("button", { name: "See the proposed plan" }));
    expect(await screen.findByRole("heading", { name: "Grading: AI grading, with your correct answers as the reference" })).toBeVisible();
    // Who can read the material is folded away, one click from the plan.
    const read = screen.getByText("Who can read your material");
    expect(screen.getByText("An AI judge, with \"People I invite\"")).not.toBeVisible();
    await user.click(read);
    expect(screen.getByText("An AI judge, with \"People I invite\"")).toBeVisible();
    const paper = new URL(screen.getByRole("link", { name: /^Create the paper/ }).getAttribute("href")!, "https://example.org");
    expect(paper.pathname).toBe("/tests/new");
    expect(paper.searchParams.get("kind")).toBe("translations");
  });

  it("asks a visitor to sign in before the team gets the request, and keeps the answers", async () => {
    const user = userEvent.setup();
    page(<EvaluationHelp />, "/evaluations/help");
    await user.type(await screen.findByLabelText("What do you want to find out?"), "A goal");
    // No task is chosen for the person, and work that no task names has its own choice.
    expect(screen.getByLabelText("Task")).toHaveValue("");
    expect(screen.getByLabelText("Task")).toBeRequired();
    await user.selectOptions(screen.getByLabelText("Task"), "My work is not in this list");
    await user.click(screen.getByRole("radio", { name: "My own material" }));
    await user.click(screen.getByRole("radio", { name: "No" }));
    await user.click(screen.getByRole("radio", { name: "I have qualified people" }));
    await user.click(screen.getByRole("button", { name: "See the proposed plan" }));
    const paper = new URL(screen.getByRole("link", { name: /^Create the paper/ }).getAttribute("href")!, "https://example.org");
    expect(paper.searchParams.has("task")).toBe(false);
    await user.click(await screen.findByRole("button", { name: /Sign in to ask the team/ }));
    expect(auth.login).toHaveBeenCalled();
    await waitFor(() => expect(window.sessionStorage.getItem("buddhistai.help-answers.v1")).toContain("A goal"));
  });
});

describe("Give", () => {
  it("saves the wish, anonymous by default, then links to the payment page", async () => {
    const start = vi.spyOn(communityApi, "startGift").mockResolvedValue({ reference: "G-TEST1", status: "started", payment_url: "https://donate.example.org/test?client_reference_id=G-TEST1" });
    const user = userEvent.setup();
    page(<GiveForm />, "/support?fund=graders#give");
    expect(screen.getByRole("radio", { name: /^Human graders/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Do not show my name in public" })).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText(/^Your wish is saved\. Reference: G-TEST1\./)).toBeVisible();
    const pay = screen.getByRole("link", { name: "Open the payment page" });
    expect(pay).toHaveAttribute("href", "https://donate.example.org/test?client_reference_id=G-TEST1");
    expect(pay).toHaveAttribute("target", "_blank");
    expect(start).toHaveBeenCalledWith(expect.objectContaining({ purpose: "graders", show_name: false, display_name: undefined }), false);
  });
});
