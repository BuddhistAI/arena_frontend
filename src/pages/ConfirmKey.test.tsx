import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ArenaRequestError } from "../api/arenaRequest";
import { papersApi } from "../api/papers";
import { MakeKey } from "../components/papers/MakeKey";
import { paperFixture } from "../test/platformFixtures";
import type { KeyAnswer, KeyConfirm, KeyItem, PaperDetail, PaperKey } from "../types/papers";
import ConfirmKey from "./ConfirmKey";

vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, isLoading: false, currentUser: { id: "me" } }) }));

const question = (id: string, status: "open" | "proposed" | "confirmed") => ({ id, input: `Question ${id}?`, answers: status === "open" ? 0 : 1, in_paper: false, status });
const KEY: PaperKey = { role: "owner", name: "Two truths", kind: "written", language: "en", questions: [question("1", "proposed"), question("2", "proposed")], to_make: 0, to_publish: 0, run: null };
const answer = (id: string): KeyAnswer => ({ id: `${id}-a`, tradition: "", text: "All things are empty of self.", guide: { must: ["Of self"], wrong: ["Nihilism"], sources: [] }, began_with: "All things are nothing.",
  changes: [{ before: "nothing", after: "empty of self", note: "This is nihilism." }], status: "proposed", confirmed_by: null, confirmed_at: null, revision: 1 });
const item = (id: string): KeyItem => ({ id, input: `Question ${id}?`, paper_answer: null, answers: [answer(id)], notes: [{ answer: "B", words: "nothing", note: "This is nihilism." }] });
const paper = { ...paperFixture({ id: "p", kind: "written", owned: true, question_count: 2 }), questions: [], tests: [] } as PaperDetail;

const show = (route = "/tests/paper/:id/key", element = <ConfirmKey />) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[route.replace(":id", "p")]}><Routes><Route path={route} element={element} /></Routes></MemoryRouter>
  </QueryClientProvider>,
);

let confirm: ReturnType<typeof vi.fn<(id: string, body: KeyConfirm) => Promise<KeyItem>>>;
beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(papersApi, "key").mockResolvedValue(KEY);
  vi.spyOn(papersApi, "keyItem").mockImplementation(async (_, id) => item(id));
  confirm = vi.fn(async (_: string, body: KeyConfirm) => ({ ...item(body.question), answers: [{ ...answer(body.question), ...body, id: "x", changes: [], status: "confirmed" as const, confirmed_by: "pema", revision: 2 }] }));
  vi.spyOn(papersApi, "confirmKey").mockImplementation(confirm);
});

describe("Confirming the answer key", () => {
  it("shows what an AI changed and why, and one press confirms it", async () => {
    const user = userEvent.setup();
    show();
    expect(await screen.findByText("Not confirmed yet")).toBeVisible();
    expect(screen.getByText("nothing", { selector: "del" })).toBeVisible();
    expect(screen.getAllByText("This is nihilism.")[0]).toBeVisible();
    expect(screen.getByText("Nihilism")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Yes, correct" }));
    expect(confirm).toHaveBeenCalledWith("p", expect.objectContaining({ question: "1", id: "1-a", revision: 1, text: "All things are empty of self." }));
    expect(await screen.findByRole("heading", { level: 2, name: "Question 2?" })).toBeVisible();
  });

  it("lets a person fix the text, the tradition and the guide", async () => {
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole("button", { name: "Fix it" }));
    const text = screen.getByRole("textbox", { name: "Correct answer" });
    await user.clear(text);
    expect(screen.getByRole("button", { name: "Confirm this answer" })).toBeDisabled();
    await user.type(text, "Mine");
    await user.type(screen.getByRole("textbox", { name: /^Tradition/ }), "Gelug");
    await user.type(screen.getByRole("textbox", { name: "Sources" }), "Text one{enter}{enter}Text two");
    await user.click(screen.getByRole("button", { name: "Confirm this answer" }));
    expect(confirm).toHaveBeenCalledWith("p", { question: "1", id: "1-a", revision: 1, text: "Mine", tradition: "Gelug", guide: { must: ["Of self"], wrong: ["Nihilism"], sources: ["Text one", "Text two"] } });
  });

  it("offers to load again when someone else was faster", async () => {
    const user = userEvent.setup();
    confirm.mockRejectedValue(new ArenaRequestError(409, "Changed on another page."));
    show();
    await user.click(await screen.findByRole("button", { name: "Yes, correct" }));
    await user.click(await screen.findByRole("button", { name: "Load again" }));
    expect(papersApi.keyItem).toHaveBeenCalledTimes(2);
  });

  it("tells an expert to grade first", async () => {
    vi.mocked(papersApi.key).mockResolvedValue({ ...KEY, role: "expert", questions: [] });
    show();
    expect(await screen.findByText(/Grade all answers to a question first/)).toBeVisible();
  });
});

describe("Making the answer key", () => {
  it("shows the highest cost first, and works without an AI", async () => {
    const user = userEvent.setup();
    vi.mocked(papersApi.key).mockResolvedValue({ ...KEY, questions: [question("1", "open"), question("2", "open")], to_make: 2 });
    vi.spyOn(papersApi, "keyOptions").mockResolvedValue({ payer: "platform", count: 2, models: [{ id: "a", name: "AI a", first: true, most_usd: 0.121 }] });
    const make = vi.spyOn(papersApi, "makeKey").mockResolvedValue(KEY);
    show("/x", <MakeKey paper={paper} />);
    await user.click(await screen.findByRole("button", { name: "Make the answer key" }));
    expect(await screen.findByText("At most $0.13")).toBeVisible();
    expect(screen.getByText("For 2 graded questions without a correct answer.")).toBeVisible();
    await user.selectOptions(screen.getByRole("combobox"), "");
    expect(screen.getByText("No cost")).toBeVisible();
    await user.click(within(screen.getByRole("form")).getByRole("button", { name: "Make the answer key" }));
    expect(make).toHaveBeenCalledWith("p", expect.objectContaining({ model_id: null, max_usd: 0 }));
  });

  it("puts only confirmed answers into the exam paper", async () => {
    const user = userEvent.setup();
    vi.mocked(papersApi.key).mockResolvedValue({ ...KEY, questions: [question("1", "confirmed"), question("2", "proposed")], to_publish: 1 });
    const publish = vi.spyOn(papersApi, "publishKey").mockResolvedValue(paper);
    show("/x", <MakeKey paper={paper} />);
    expect(await screen.findByText("1 of 2 questions have a confirmed answer")).toBeVisible();
    expect(screen.getByRole("link", { name: "Confirm 1 answer" })).toHaveAttribute("href", "/tests/paper/p/key");
    await user.click(screen.getByRole("button", { name: "Put 1 confirmed question into the exam paper" }));
    expect(publish).toHaveBeenCalledWith("p");
  });

  it("is not there before anything is graded", async () => {
    vi.mocked(papersApi.key).mockResolvedValue({ ...KEY, questions: [question("1", "open")] });
    const { container } = show("/x", <MakeKey paper={paper} />);
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
