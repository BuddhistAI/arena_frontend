import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import EvaluateAI from "./EvaluateAI";
import { platformApi } from "../api/platform";
import { arenaChallengesApi } from "../api/arenaChallenges";
import { userApi } from "../api/user";
import type { ArenaChallenge } from "../types/arenaChallenge";
import type { User } from "../types/user";
import { evaluationFixture, optionsFixture } from "../test/platformFixtures";

const auth = vi.hoisted(() => ({
  isAuthenticated: true, isLoading: false,
  currentUser: { id: "test-evaluator", email: "evaluator@example.test" },
  getToken: vi.fn().mockResolvedValue("token"), login: vi.fn(), logout: vi.fn(), error: null,
}));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => auth }));

const challenge = (id: string, overrides: Partial<ArenaChallenge> = {}): ArenaChallenge => ({
  id, name: `Challenge ${id}`, type: "translation", source_language: "bo", target_language: "en",
  prompt: "", skill: null, description: null, status: "live", access: "evaluators", can_battle: true,
  battle_count: 0, created_by: "owner", created_at: "2026-12-17T00:00:00Z", closed_at: null,
  question_count: 20, questions_done: 0, ...overrides,
});

const signedInAs = (role: User["role"]) =>
  vi.spyOn(userApi, "getCurrentUser").mockResolvedValue({ success: true, message: "", data: { id: "test-evaluator", role } as User });

const page = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/evaluate"]}><EvaluateAI /></MemoryRouter></QueryClientProvider>);
};

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network call in test")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
  vi.spyOn(platformApi, "evaluations").mockResolvedValue({ items: [evaluationFixture], total: 1 });
  vi.spyOn(arenaChallengesApi, "list").mockResolvedValue([
    challenge("new"),
    challenge("half", { questions_done: 12 }),
    challenge("done", { questions_done: 20 }),
    challenge("open", { access: "open" }),
    challenge("closed", { status: "closed" }),
    challenge("other", { can_battle: false }),
  ]);
});

it("puts an evaluator's assignments first, with progress and one button each", async () => {
  signedInAs("user");
  page();
  const section = await screen.findByRole("region", { name: "Your assignments" });
  const items = within(section).getAllByRole("listitem");
  expect(items.map((item) => within(item).getByRole("heading").textContent)).toEqual(["Challenge new", "Challenge half", "Challenge done"]);
  expect(within(items[0]).getByText("20 questions")).toBeVisible();
  expect(within(items[0]).getByRole("link", { name: "Start grading Challenge new" })).toHaveAttribute("href", "/arena?arena=new&start=1");
  expect(within(items[1]).getByText("12 of 20 done")).toBeVisible();
  expect(within(items[1]).getByRole("link", { name: "Continue grading Challenge half" })).toBeVisible();
  expect(within(items[2]).getByText("All 20 questions done")).toBeVisible();
});

it("shows admins no assignments: they may grade everywhere", async () => {
  signedInAs("admin");
  page();
  expect((await screen.findAllByText("Translation test evaluation")).length).toBeGreaterThan(0);
  expect(screen.queryByRole("region", { name: "Your assignments" })).not.toBeInTheDocument();
});

it("tells a new evaluator with nothing to grade to send the admin their email", async () => {
  signedInAs("user");
  vi.mocked(arenaChallengesApi.list).mockResolvedValue([]);
  vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [], total: 0 });
  page();
  expect(await screen.findByRole("heading", { name: "You're not assigned to an evaluation yet" })).toBeVisible();
  expect(screen.getByText("evaluator@example.test")).toBeVisible();
  expect(screen.getByRole("button", { name: "Copy email" })).toBeEnabled();
  expect(screen.getByRole("link", { name: "Or create your own evaluation" })).toBeVisible();
});
