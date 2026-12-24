import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { papersApi } from "../api/papers";
import { MakeChoices } from "../components/papers/MakeChoices";
import { paperFixture } from "../test/platformFixtures";
import type { ChoicesConfirm, ChoicesItem, PaperChoices, PaperDetail } from "../types/papers";
import ConfirmChoices from "./ConfirmChoices";

vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, isLoading: false, currentUser: { id: "me" } }) }));

const STATE: PaperChoices = { role: "owner", name: "Two truths", kind: "written", language: "en", questions: [{ id: "1", input: "Open 1?", choices: 1, status: "proposed" }, { id: "2", input: "Open 2?", choices: 1, status: "proposed" }],
  total: 2, confirmed: 0, to_make: 0, stay_open: 0, no_key: 0, to_check: 2, given_away: 0, ready: 0, paper: null, to_publish: false, run: null };
const item = (id: string): ChoicesItem => ({ id, input: `Open ${id}?`, accepted: [{ tradition: "Gelug", text: "The accepted answer." }], questions: [{ id: `${id}-q`, point: "One point", text: "Which one?", revision: 2, giveaway: null,
  status: "proposed", confirmed_by: null, confirmed_at: null, choices: [{ id: "w1", text: "First wrong", correct: false, said: "said first", answer: "B" }, { id: "r", text: "Right", correct: true, said: null, answer: null },
    { id: "w2", text: "Second wrong", correct: false, said: "said second", answer: "C" }, { id: "w3", text: "Third wrong", correct: false, said: "said third", answer: "C" }] }] });
const paper = { ...paperFixture({ id: "p", kind: "written", owned: true, question_count: 2 }), questions: [], tests: [] } as PaperDetail;

const show = (route = "/tests/paper/:id/choices", element = <ConfirmChoices />) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[route.replace(":id", "p")]}><Routes><Route path={route} element={element} /></Routes></MemoryRouter>
  </QueryClientProvider>,
);

let confirm: ReturnType<typeof vi.fn<(id: string, body: ChoicesConfirm) => Promise<ChoicesItem>>>;
beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(papersApi, "choices").mockResolvedValue(STATE);
  vi.spyOn(papersApi, "choicesItem").mockImplementation(async (_, id) => item(id));
  confirm = vi.fn(async (_: string, body: ChoicesConfirm) => { const saved = item(body.id[0]); saved.questions[0] = { ...saved.questions[0], status: "confirmed", revision: 3 }; return saved; });
  vi.spyOn(papersApi, "confirmChoices").mockImplementation(confirm);
});

describe("Confirming multiple choice", () => {
  it("shows where each wrong choice comes from, and one press confirms it", async () => {
    const user = userEvent.setup();
    show();
    expect(await screen.findByRole("textbox", { name: "Choice B, correct" })).toHaveValue("Right");
    expect(screen.getByRole("textbox", { name: "Choice A, wrong" })).toHaveAccessibleDescription("Answer B says: said first");
    expect(screen.getByText("The accepted answer.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Yes, correct" }));
    expect(confirm).toHaveBeenCalledWith("p", expect.objectContaining({ id: "1-q", revision: 2, text: "Which one?", point: "One point" }));
    expect(await screen.findByRole("heading", { level: 2, name: "Open 2?" })).toBeVisible();
  });

  it("lets a person correct and remove choices, but keeps three", async () => {
    const user = userEvent.setup();
    show();
    await user.type(await screen.findByRole("textbox", { name: "Choice A, wrong" }), "!");
    expect(screen.queryByRole("button", { name: "Remove choice B" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove choice D" }));
    expect(screen.queryByRole("button", { name: /Remove choice/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirm with my changes" }));
    expect(confirm.mock.calls[0][1].choices).toEqual([{ id: "w1", text: "First wrong!" }, { id: "r", text: "Right" }, { id: "w2", text: "Second wrong" }]);
  });
});

describe("Making multiple choice", () => {
  it("makes them with the highest cost in sight", async () => {
    const user = userEvent.setup();
    vi.mocked(papersApi.choices).mockResolvedValue({ ...STATE, questions: [], total: 0, to_check: 0, to_make: 3, stay_open: 4 });
    vi.spyOn(papersApi, "choicesOptions").mockResolvedValue({ payer: "platform", count: 3, models: [{ id: "a", name: "AI a", first: true, most_usd: 0.2 }] });
    const start = vi.spyOn(papersApi, "startChoices").mockResolvedValue(STATE);
    show("/x", <MakeChoices paper={paper} />);
    expect(await screen.findByText("4 questions stay open questions: every AI answered them well.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Make multiple choice" }));
    expect(await screen.findByText("At most $0.20")).toBeVisible();
    await user.click(within(screen.getByRole("form")).getByRole("button", { name: "Make multiple choice" }));
    expect(start).toHaveBeenCalledWith("p", expect.objectContaining({ purpose: "choices", model_id: "a", max_usd: 0.2 }));
  });

  it("leaves out what can be guessed, and says what is not checked", async () => {
    const user = userEvent.setup();
    vi.mocked(papersApi.choices).mockResolvedValue({ ...STATE, total: 5, confirmed: 5, given_away: 1, to_check: 2, ready: 4, to_publish: true });
    const publish = vi.spyOn(papersApi, "publishChoices").mockResolvedValue(paper);
    show("/x", <MakeChoices paper={paper} />);
    expect(await screen.findByText(/1 question is too easy to guess/)).toBeVisible();
    expect(screen.getByText("2 questions are not checked for guessing yet.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Write the choices again" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Make an exam paper with 4 questions" }));
    expect(publish).toHaveBeenCalledWith("p");
  });

  it("is not there without confirmed answers", async () => {
    vi.mocked(papersApi.choices).mockResolvedValue({ ...STATE, questions: [], total: 0, no_key: 2 });
    const { container } = show("/x", <MakeChoices paper={paper} />);
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
