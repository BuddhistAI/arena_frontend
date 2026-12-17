import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { battlesApi } from "../../api/battles";
import i18n from "../../i18n";
import type { Battle, ResponseNote } from "../../types/battle";
import BattleView from "../BattleView";

vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, currentUser: { id: "voter" } }) }));

const ready: Battle = {
  id: "battle", arena_challenge_id: "challenge", question_id: null, question_number: null,
  input_text: "What is compassion?", source_text: "སྙིང་རྗེ་ཅི་ཡིན།", status: "ready",
  output_a: "Compassion is a wish.", output_b: "It is kindness.", output_translation: "done",
  output_a_translated: "སྙིང་རྗེ་ནི་འདོད་པའོ།", output_b_translated: "བྱམས་པ་ཡིན།",
  model_a: null, model_b: null, result: null, note: null,
  created_at: "2026-12-15T00:00:00Z", voted_at: null,
};
const note: ResponseNote = {
  id: "n1", side: "a", version: "translated", start_offset: 0, end_offset: 11, quote: "སྙིང་རྗེ་ནི",
  comment: "Good term.", edited_after_battle: false,
  created_at: "2026-12-15T00:00:00Z", updated_at: "2026-12-15T00:00:00Z",
};

const page = (battle: Battle) => {
  vi.spyOn(battlesApi, "get").mockResolvedValue(battle);
  const vote = vi.spyOn(battlesApi, "vote").mockImplementation(() => new Promise(() => {}));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter>
    <BattleView battleId="battle" arenaChallengeLabel="Q&A" arenaChallengeType="question_answer" presetQuestions={false} onStarted={vi.fn()} />
  </MemoryRouter></QueryClientProvider>);
  return vote;
};

const responseA = () => screen.findByRole("region", { name: "Response A" });

const drag = async (container: HTMLElement, words: string) => {
  const piece = [...container.querySelectorAll("[data-offset]")].find((found) => found.textContent!.includes(words))!;
  const text = piece.firstChild as Text;
  const start = text.data.indexOf(words);
  window.getSelection()!.setBaseAndExtent(text, start, text, start + words.length);
  fireEvent.mouseUp(piece);
  await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
  Range.prototype.getBoundingClientRect = () => new DOMRect(10, 10, 10, 10);
});

it("saves a note on words of the Tibetan answer, then highlights them", async () => {
  page(ready);
  const add = vi.spyOn(battlesApi, "addNote").mockResolvedValue({ ...note, start_offset: 9, end_offset: 11, quote: "ནི" });
  await drag(await responseA(), "ནི");
  const box = within(screen.getByRole("dialog", { name: "Note on Response A" }));
  expect(box.getByText("ནི")).toBeVisible();
  expect(box.getByRole("button", { name: "Save note" })).toBeDisabled();
  await userEvent.type(box.getByRole("textbox"), "Good term.");
  await userEvent.click(box.getByRole("button", { name: "Save note" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  const start = ready.output_a_translated!.indexOf("ནི");
  expect(add).toHaveBeenCalledWith("battle", {
    side: "a", version: "translated", start_offset: start, end_offset: start + 2, comment: "Good term.",
  });
  expect(within(await responseA()).getByRole("list", { name: "Notes on Response A (1)" })).toHaveTextContent("Good term.");
});

it("saves a note on the English answer as the original one", async () => {
  page(ready);
  const add = vi.spyOn(battlesApi, "addNote").mockImplementation(() => new Promise(() => {}));
  await userEvent.click(await screen.findByRole("button", { name: "English" }));
  await drag(screen.getByRole("region", { name: "Response B" }), "kindness");
  await userEvent.type(screen.getByRole("textbox"), "Too narrow.{Tab}{Tab}{Enter}");
  expect(add).toHaveBeenCalledWith("battle", {
    side: "b", version: "original", start_offset: 6, end_offset: 14, comment: "Too narrow.",
  });
});

it("holds the vote, by button and by key, while a note is unsaved", async () => {
  const vote = page(ready);
  await drag(await responseA(), "ནི");
  await userEvent.type(screen.getByRole("textbox"), "1 thing");
  expect(screen.getByText(/Save or cancel the note/)).toBeVisible();
  expect(screen.getByRole("button", { name: /^A is better/ })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Skip" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "English" })).toBeDisabled();
  fireEvent.keyDown(document.body, { key: "1" });
  expect(vote).not.toHaveBeenCalled();
  await userEvent.click(document.body);
  expect(screen.getByRole("textbox")).toHaveValue("1 thing");
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^A is better/ })).toBeEnabled();
});

it("updates and deletes a note opened from its highlight", async () => {
  page({ ...ready, response_notes: [note] });
  const update = vi.spyOn(battlesApi, "updateNote").mockResolvedValue({ ...note, comment: "Better term." });
  const remove = vi.spyOn(battlesApi, "deleteNote").mockResolvedValue(undefined);
  const mark = (await responseA()).querySelector("mark")!;
  expect(mark).toHaveTextContent("སྙིང་རྗེ་ནི");
  fireEvent.click(mark);
  const text = screen.getByRole("textbox");
  expect(text).toHaveValue("Good term.");
  await userEvent.clear(text);
  await userEvent.type(text, "Better term.");
  await userEvent.click(screen.getByRole("button", { name: "Update note" }));
  expect(update).toHaveBeenCalledWith("battle", "n1", "Better term.");
  await userEvent.click(await screen.findByRole("button", { name: /Better term\./ }));
  await userEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(remove).toHaveBeenCalledWith("battle", "n1");
  await waitFor(() => expect(document.querySelector("mark")).toBeNull());
});

it("shows a note only on the version it was written on, and says where the others are", async () => {
  page({ ...ready, response_notes: [note] });
  await responseA();
  await userEvent.click(screen.getByRole("button", { name: "English" }));
  expect((await responseA()).querySelector("mark")).toBeNull();
  expect(within(await responseA()).getByText("1 more note on the Tibetan version")).toBeVisible();
});

it.each(["voted", "skipped"] as const)("only lets a note be updated once the battle is %s", async (status) => {
  page({ ...ready, status, response_notes: [note] });
  await userEvent.click(await screen.findByRole("button", { name: /Good term\./ }));
  expect(screen.getByRole("textbox")).toHaveValue("Good term.");
  expect(screen.getByText(/marked as edited afterwards/)).toBeVisible();
  expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  if (status === "skipped") return;
  await drag(await responseA(), "འདོད");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("keeps the full-screen response open when Escape closes a note on it", async () => {
  page(ready);
  await userEvent.click(await screen.findByRole("button", { name: "Expand Response A" }));
  const expanded = screen.getByRole("dialog", { name: "Response A" });
  await drag(expanded, "ནི");
  expect(screen.getByRole("dialog", { name: "Note on Response A" })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog", { name: "Note on Response A" })).not.toBeInTheDocument();
  expect(expanded).toBeVisible();
});

it("opens a note only from the line that is colored, not from the rest of the word's tall box", async () => {
  page({ ...ready, response_notes: [note] });
  const region = await responseA();
  const mark = region.querySelector<HTMLElement>("mark")!;
  // A 60px box around a 30px line: colored from 15 to 45.
  mark.style.lineHeight = "30px";
  mark.getClientRects = () => [new DOMRect(100, 0, 50, 60)] as unknown as DOMRectList;
  const click = (x: number, y: number) => fireEvent.click(region.querySelector("p")!, { detail: 1, clientX: x, clientY: y });
  click(120, 55);
  click(120, 5);
  click(160, 30);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  click(120, 40);
  expect(screen.getByRole("textbox")).toHaveValue("Good term.");
});
