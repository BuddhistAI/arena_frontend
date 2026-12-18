import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import EvaluationEvidence from "./EvaluationEvidence";
import { evaluationFixture } from "../../test/platformFixtures";

const { arenaRequest } = vi.hoisted(() => ({ arenaRequest: vi.fn() }));
vi.mock("../../api/arenaRequest", () => ({ arenaRequest }));
vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => ({
  isAuthenticated: true, isLoading: false, currentUser: { id: "owner" }, getToken: async () => "token", login: vi.fn(),
}) }));

const TIBETAN = "སྟོང་པ་ཉིད་ཅི་ཡིན།";
const item = { id: "q1", input: TIBETAN, input_en: "What is emptiness?", input_bo: TIBETAN, translation: "done" };
const listing = { items: [item], total: 1, case_count: 1, topics: [], full_access: true, sample_count: 0,
  references_available: false, untranslated_count: 0, translating: false };
const battles = [{ id: "b1", voted_at: "2026-12-16T00:00:00Z", result: "a", translation_failed: false,
  a: { model_id: "test/alpha", name: "Alpha", en: "Lack of own-being.", bo: "རང་བཞིན་མེད་པའོ།" },
  b: { model_id: "test/beta", name: "Beta", en: "Nothing at all.", bo: "ཅི་ཡང་མེད་པའོ།" } }];

function page({ list = listing, detail = { ...item, answers: [], comparisons: [], battles, battle_count: 1 }, manage = true } = {}) {
  arenaRequest.mockImplementation(async (path: string) =>
    path.endsWith("/translate-questions") ? { translating: 1 } : path.includes("case_id=") ? detail : list);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter>
    <EvaluationEvidence evaluation={{ ...evaluationFixture, task: "question_answer", status: "published", can_manage: manage }} method="human" tab="questions" />
  </MemoryRouter></QueryClientProvider>);
}

beforeEach(() => { arenaRequest.mockReset(); });

it("shows the question and both voted answers in Tibetan and English to the owner", async () => {
  page();
  expect(await screen.findByText(TIBETAN)).toBeVisible();
  expect(screen.getByText("What is emptiness?")).toBeVisible();
  const alpha = within(await screen.findByRole("region", { name: "Alpha" }));
  expect(alpha.getByText("Lack of own-being.")).toBeVisible();
  expect(alpha.getByText("རང་བཞིན་མེད་པའོ།")).toBeVisible();
  expect(alpha.getByText("Chosen")).toBeVisible();
  expect(within(screen.getByRole("region", { name: "Beta" })).getByText("ཅི་ཡང་མེད་པའོ།")).toBeVisible();

  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Tibetan" }));
  expect(alpha.queryByText("Lack of own-being.")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "English" }));
  expect(alpha.getByText("Lack of own-being.")).toBeVisible();
  expect(alpha.queryByText("རང་བཞིན་མེད་པའོ།")).not.toBeInTheDocument();
});

it("shows voters the question in both languages but asks for no answers", async () => {
  page({ manage: false });
  expect(await screen.findByText("What is emptiness?")).toBeVisible();
  expect(screen.queryByRole("button", { name: /answers/i })).not.toBeInTheDocument();
  expect(arenaRequest.mock.calls.every(([path]) => !path.includes("case_id="))).toBe(true);
});

it("says which language an older answer is missing in", async () => {
  page({ detail: { ...item, answers: [], comparisons: [], battle_count: 1,
    battles: [{ ...battles[0], a: { ...battles[0].a, bo: null as unknown as string } }] } });
  const alpha = within(await screen.findByRole("region", { name: "Alpha" }));
  expect(alpha.getByText("Not available in Tibetan.")).toBeVisible();
});

it("lets the owner translate questions that are in one language only", async () => {
  const single = { ...item, input_en: null, input_bo: null, translation: "failed" };
  page({ list: { ...listing, items: [single], untranslated_count: 1 } as unknown as typeof listing,
    detail: { ...single, answers: [], comparisons: [], battles: [], battle_count: 0, translation_error: "Budget exhausted." } as never });
  expect(await screen.findByText(/could not be translated\. Budget exhausted\./)).toBeVisible();
  expect(screen.getByText(/No answers yet/)).toBeVisible();
  await userEvent.setup().click(screen.getByRole("button", { name: "Translate the question" }));
  await waitFor(() => expect(arenaRequest).toHaveBeenCalledWith(
    expect.stringMatching(/\/translate-questions$/), { method: "POST" }));
});
