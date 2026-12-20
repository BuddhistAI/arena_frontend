import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import BattleView from "./BattleView";
import { battlesApi } from "../api/battles";
import i18n from "../i18n";
import type { ArenaWording } from "../types/arenaChallenge";
import type { Battle } from "../types/battle";

vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, currentUser: { id: "test-voter" } }) }));

const ready: Battle = {
  id: "test-human-battle", arena_challenge_id: "test-human-challenge",
  question_id: null, question_number: null, input_text: "What is compassion?",
  source_text: null, status: "ready", output_a: "", output_b: "A visible answer.",
  output_translation: null, output_a_translated: null, output_b_translated: null,
  model_a: null, model_b: null, result: null, note: null,
  created_at: "2026-12-15T00:00:00Z", voted_at: null,
};

function page(battle: Battle, wording: ArenaWording = "question_answer", presetQuestions = false, onStarted = vi.fn()) {
  vi.spyOn(battlesApi, "get").mockResolvedValue(battle);
  // Keep the vote pending so the test checks the submitted decision before reveal.
  vi.spyOn(battlesApi, "vote").mockImplementation(() => new Promise<Battle>(() => {}));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter>
    <BattleView battleId={battle.id} arenaChallengeLabel="Buddhist knowledge" wording={wording} presetQuestions={presetQuestions} onStarted={onStarted} />
  </MemoryRouter></QueryClientProvider>);
}

beforeEach(async () => {
  await i18n.changeLanguage("en");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network request")));
});

it("explains a completed empty side, preserves the visible answer and allows a preference vote", async () => {
  page(ready);
  const first = within(await screen.findByRole("region", { name: "Response A" }));
  const second = within(screen.getByRole("region", { name: "Response B" }));
  expect(first.getByRole("note")).toHaveTextContent("No visible answer");
  expect(first.getByText(/You can still vote on this response/)).toBeVisible();
  expect(first.queryByRole("button", { name: /Expand/ })).not.toBeInTheDocument();
  expect(second.getByText("A visible answer.")).toBeVisible();
  expect(second.getByRole("button", { name: "Expand Response B" })).toBeEnabled();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /^B is better/ }));
  await user.click(screen.getByRole("button", { name: "Submit vote" }));
  await waitFor(() => expect(battlesApi.vote).toHaveBeenCalledWith(ready.id, "b", undefined));
});

it.each([false, true])("allows Both are poor when both outcomes have no visible text (translated: %s)", async (translated) => {
  page({ ...ready, output_b: "\n\t\u2003", ...(translated ? {
    source_text: "དྲི་བ།", output_translation: "done" as const,
    output_a_translated: "", output_b_translated: "\n\t\u2003",
  } : {}) });
  expect(await screen.findAllByText("No visible answer")).toHaveLength(2);
  expect(screen.queryByRole("button", { name: /Expand Response/ })).not.toBeInTheDocument();
  for (const name of [/^A is better/, /^B is better/, /^Tie/, /^Both are poor/]) {
    expect(screen.getByRole("button", { name })).toBeEnabled();
  }
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /^Both are poor/ }));
  await user.click(screen.getByRole("button", { name: "Submit vote" }));
  await waitFor(() => expect(battlesApi.vote).toHaveBeenCalledWith(ready.id, "both_worst", undefined));
});

it("shows a completed empty side immediately while the other answer is still being translated", async () => {
  page({ ...ready, source_text: "དྲི་བ།", output_translation: "pending" });
  const first = within(await screen.findByRole("region", { name: "Response A" }));
  const second = within(screen.getByRole("region", { name: "Response B" }));
  expect(first.getByText("No visible answer")).toBeVisible();
  expect(first.queryByText(/Translating the answers/)).not.toBeInTheDocument();
  expect(second.getByText(/Translating the answers/)).toBeVisible();
  expect(second.queryByText("No visible answer")).not.toBeInTheDocument();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "English" }));
  expect(second.getByText("A visible answer.")).toBeVisible();
  expect(first.getByText("No visible answer")).toBeVisible();
});

const decided: Battle = {
  ...ready, status: "voted", result: "b", voted_at: "2026-12-15T00:01:00Z", auto_result: "no_visible_answer",
  model_a: { id: "test/thinking-model", display_name: "Thinking model" },
  model_b: { id: "test/other-model", display_name: "Other model" },
};

it("never asks to vote on a battle decided because an AI gave no answer, and starts the next question", async () => {
  const start = vi.spyOn(battlesApi, "start").mockResolvedValue({ id: "test-next-battle", status: "generating" });
  const onStarted = vi.fn();
  page({ ...decided, question_id: "test-question", question_number: 3 }, "question_answer", true, onStarted);
  expect(await screen.findByText(/One of the AIs gave no answer, even when asked again/)).toBeVisible();
  expect(screen.queryByRole("region", { name: "Response A" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /is better/ })).not.toBeInTheDocument();
  await waitFor(() => expect(onStarted).toHaveBeenCalledWith("test-next-battle"));
  expect(start).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledWith({ arena_challenge_id: ready.arena_challenge_id });
});

it("offers to try the same text again where neither AI answered and the user typed the question", async () => {
  const start = vi.spyOn(battlesApi, "start").mockResolvedValue({ id: "test-next-battle", status: "generating" });
  page({ ...decided, result: "both_worst", output_b: "" });
  expect(await screen.findByText(/Neither AI gave an answer/)).toBeVisible();
  expect(start).not.toHaveBeenCalled();
  await userEvent.setup().click(screen.getByRole("button", { name: /Try again/ }));
  await waitFor(() => expect(start).toHaveBeenCalledWith({ arena_challenge_id: ready.arena_challenge_id, input_text: ready.input_text }));
});

it("keeps pending null outputs distinct from completed empty answers and disables votes", async () => {
  page({ ...ready, status: "generating", output_a: null, output_b: null });
  await screen.findByRole("region", { name: "Response A" });
  expect(screen.queryByText("No visible answer")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Expand Response/ })).not.toBeInTheDocument();
  for (const name of [/^A is better/, /^B is better/, /^Tie/, /^Both are poor/]) {
    expect(screen.getByRole("button", { name })).toBeDisabled();
  }
});

it("keeps genuinely failed battles on the retry path without showing votable empty responses", async () => {
  page({ ...ready, status: "failed", output_a: null, output_b: null });
  expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't produce answers/);
  expect(screen.getByRole("button", { name: /Try again/ })).toBeEnabled();
  expect(screen.queryByText("No visible answer")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^Both are poor/ })).not.toBeInTheDocument();
});

it("shows a question uploaded in English, and its answers, in English first", async () => {
  const battle: Battle = { ...ready, source_text: "སྙིང་རྗེ་ཅི་ཡིན།", output_a: "English answer.", output_translation: "done",
    output_a_translated: "བོད་ཡིག་གི་ལན།", output_b_translated: "མཐོང་ཐུབ་པའི་ལན།" };
  vi.spyOn(battlesApi, "get").mockResolvedValue(battle);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(<QueryClientProvider client={client}><MemoryRouter>
    <BattleView battleId={battle.id} arenaChallengeLabel="Buddhist knowledge" wording="question_answer"
      presetQuestions sourceLanguage="en" onStarted={vi.fn()} />
  </MemoryRouter></QueryClientProvider>);
  expect(await screen.findByText("English answer.")).toBeVisible();
  expect(screen.getByText("སྙིང་རྗེ་ཅི་ཡིན།")).toBeVisible();
  await userEvent.setup().click(screen.getByRole("button", { name: "Tibetan" }));
  expect(screen.getByText("བོད་ཡིག་གི་ལན།")).toBeVisible();
});

it("shows each segment with its line breaks, and says whether the text was kept", async () => {
  page({ ...ready, question_number: 1, input_text: "ཀ་ཁ། །ག་ང་། །ཅ་ཆ།",
    output_a: "ཀ་ཁ། །\nག་ང་། །\n\n<small>ཅ་ཆ།</small>", output_b: "ཀ་ཁ། །\n\nག་ང་། །" }, "segmentation");
  const first = within(await screen.findByRole("region", { name: "Response A" }));
  const second = within(screen.getByRole("region", { name: "Response B" }));
  expect(screen.getByText("Passage 01")).toBeVisible();
  expect(first.getAllByRole("group")).toHaveLength(2);
  expect(first.getByRole("group", { name: "Segment 1" }).lastElementChild!.textContent).toBe("ཀ་ཁ། །\nག་ང་། །");
  expect(first.getByText("ཅ་ཆ།").closest("small")).not.toBeNull();
  expect(first.getByText("All the Tibetan text was kept")).toBeVisible();
  expect(second.getByText("The Tibetan text was changed")).toBeVisible();
  expect(screen.getByText("stanzas and mantras stay whole")).toBeVisible();
  // Notes are kept by where their words stand in the answer as written.
  expect(first.getByText("ཅ་ཆ།")).toHaveAttribute("data-offset", String("ཀ་ཁ། །\nག་ང་། །\n\n<small>".length));
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /^A is better/ }));
  await user.click(screen.getByRole("button", { name: "Submit vote" }));
  await waitFor(() => expect(battlesApi.vote).toHaveBeenCalledWith(ready.id, "a", undefined));
});

it("leaves other answers as markdown, with no text check", async () => {
  page({ ...ready, output_a: "One\n\nTwo" });
  expect(await screen.findByText("One")).toBeVisible();
  expect(screen.queryByRole("group", { name: "Segment 1" })).not.toBeInTheDocument();
  expect(screen.queryByText(/Tibetan text was/)).not.toBeInTheDocument();
});

it("shows voters a preset question's text reference, topic and type, in the UI language", async () => {
  page({
    ...ready, question_id: "q1", question_number: 1,
    question_details: { text_reference: "དབུ་མ་ལ་འཇུག་པ། ༦.༢༣", topic: "བདེན་པ་གཉིས།", question_type: "debate" },
  });
  const details = within(await screen.findByRole("list", { name: "About this question" }));
  expect(details.getByText("དབུ་མ་ལ་འཇུག་པ། ༦.༢༣")).toBeVisible();
  expect(details.getByText("བདེན་པ་གཉིས།")).toBeVisible();
  expect(details.getByText("Debate")).toBeVisible();
});

it("shows no question details where the question has none", async () => {
  page({ ...ready, question_id: "q1", question_number: 1, question_details: null });
  await screen.findByRole("region", { name: "Response A" });
  expect(screen.queryByRole("list", { name: "About this question" })).not.toBeInTheDocument();
});

it("only chooses a vote on a click or a number key, and sends it on Submit vote", async () => {
  page({ ...ready, output_a: "First answer." });
  await screen.findByText("First answer.");
  const user = userEvent.setup();
  const submit = screen.getByRole("button", { name: "Submit vote" });
  expect(submit).toBeDisabled();

  await user.click(screen.getByRole("button", { name: /^A is better/ }));
  await user.keyboard("2");
  expect(screen.getByRole("button", { name: /^B is better/ })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: /^A is better/ })).toHaveAttribute("aria-pressed", "false");
  expect(battlesApi.vote).not.toHaveBeenCalled();

  await user.keyboard("{Escape}");
  expect(submit).toBeDisabled();
  await user.keyboard("{Enter}");
  expect(battlesApi.vote).not.toHaveBeenCalled();

  await user.keyboard("3");
  await user.keyboard("{Enter}");
  await waitFor(() => expect(battlesApi.vote).toHaveBeenCalledWith(ready.id, "draw", undefined));
});

it("sends the chosen vote on Enter while its button has focus, instead of clearing it", async () => {
  page({ ...ready, output_a: "First answer." });
  await screen.findByText("First answer.");
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /^Both are poor/ }));
  expect(screen.getByRole("button", { name: /^Both are poor/ })).toHaveFocus();

  await user.keyboard("{Enter}");

  await waitFor(() => expect(battlesApi.vote).toHaveBeenCalledWith(ready.id, "both_worst", undefined));
  expect(battlesApi.vote).toHaveBeenCalledTimes(1);
});

it("clears a chosen vote when it is chosen again", async () => {
  page({ ...ready, output_a: "First answer." });
  await screen.findByText("First answer.");
  const user = userEvent.setup();
  const a = screen.getByRole("button", { name: /^A is better/ });
  await user.click(a);
  await user.click(a);
  expect(a).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByRole("button", { name: "Submit vote" })).toBeDisabled();
});

it("explains how to judge and what each vote means, open the first time only", async () => {
  window.localStorage.clear();
  const first = page(ready);
  const guide = (await screen.findByText("How to judge")).closest("details")!;
  expect(guide).toHaveAttribute("open");
  expect(within(guide).getByText("answers the question that was asked")).toBeVisible();
  expect(screen.getByRole("button", { name: /^Tie About equally good/ })).toBeEnabled();
  expect(screen.getByRole("button", { name: /^Both are poor Neither is acceptable/ })).toBeEnabled();
  expect(screen.getByText(/A vote can't be changed/)).toBeVisible();
  first.unmount();
  page(ready);
  expect((await screen.findByText("How to judge")).closest("details")).not.toHaveAttribute("open");
});
