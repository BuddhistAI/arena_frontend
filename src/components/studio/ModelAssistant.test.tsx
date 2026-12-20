import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ModelAssistant from "./ModelAssistant";
import { contributionsApi } from "../../api/contributions";
import { ArenaRequestError } from "../../api/arenaRequest";
import type { ModelAssistantContext, ModelAssistantReply, ModelSuggestion } from "../../types/contributions";

const context: ModelAssistantContext = {
  task: "question_answer", input_language: "bo", output_language: "bo", methods: ["ai"],
  needs_tools: false, source_details: null,
};
const item = (model_id: string, name: string, extra: Partial<ModelSuggestion> = {}): ModelSuggestion => ({
  model_id, name, provider: "Test", tag: "top_rated",
  reason: { code: "similar_rank", params: { rank: 1, evaluations: 2, samples: 410, tier: "source" } },
  prompt_price_per_million: "3", completion_price_per_million: "15", ...extra,
});
const suggested: ModelAssistantReply = {
  reply: "I chose models with results on similar Geluk exams.",
  choices: ["Cheaper", "Why these?"],
  source_details: null,
  suggestion: {
    evidence_tier: "source",
    contestants: [
      item("test/alpha", "Alpha"),
      item("monlam/melong", "Melong", { tag: "specialist", reason: { code: "specialist", params: { language: "bo" } } }),
      item("test/cheap", "Cheap", { tag: "baseline", reason: { code: "cheapest", params: {} } }),
    ],
    judges: [item("judge/one", "Judge One", { tag: "judge", reason: { code: "independent_judge", params: {} } })],
  },
};

function show(props: Partial<Parameters<typeof ModelAssistant>[0]> = {}) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const onApply = vi.fn();
  const onSourceDetails = vi.fn();
  render(<QueryClientProvider client={client}>
    <ModelAssistant context={context} onApply={onApply} onSourceDetails={onSourceDetails}
      sourceQuestion="Where do these questions come from?" {...props} />
  </QueryClientProvider>);
  return { onApply, onSourceDetails };
}

// "Help me choose", then skip the source form: suggestions follow at once.
async function toSuggestion(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Help me choose" }));
  await user.click(screen.getByRole("button", { name: "Skip" }));
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network request")));
});

describe("model assistant", () => {
  it("asks only where the questions come from, then suggests with what was just typed", async () => {
    const user = userEvent.setup();
    const ask = vi.spyOn(contributionsApi, "modelAssistant").mockResolvedValue(suggested);
    const { onSourceDetails } = show();
    expect(screen.getByText(/AIs to judge them/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Help me choose" }));
    expect(ask).not.toHaveBeenCalled();
    const form = screen.getByRole("group", { name: "Where do these questions come from?" });
    expect(within(form).getByRole("textbox", { name: "Tradition" })).toHaveAttribute("placeholder", "e.g. Geluk");
    expect(within(form).getByRole("textbox", { name: "Class or year" })).toHaveAttribute("placeholder", "e.g. Year 3");
    await user.type(within(form).getByRole("textbox", { name: "Tradition" }), "Geluk");
    await user.type(within(form).getByRole("textbox", { name: "College" }), "Sera Je{Enter}");
    expect(onSourceDetails).toHaveBeenCalledWith({ tradition: "Geluk", college: "Sera Je" });
    expect(screen.getByText("Geluk · Sera Je")).toBeInTheDocument();
    expect(await screen.findByText(suggested.reply)).toBeInTheDocument();
    expect(ask).toHaveBeenCalledOnce();
    expect(ask).toHaveBeenLastCalledWith({
      context: { ...context, source_details: { tradition: "Geluk", college: "Sera Je" } },
      locale: "en", suggest: { goal: "best" },
      messages: [{ role: "user", text: "Help me choose" }, { role: "user", text: "Geluk · Sera Je" }],
    });
    // No budget, cost or goal questions anywhere.
    expect(screen.queryByText(/budget|what matters most/i)).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Saved where the questions come from to step 4.");
  });

  it("suggests at once when step 4 already has the source, and sends follow-ups as chat", async () => {
    const user = userEvent.setup();
    const ask = vi.spyOn(contributionsApi, "modelAssistant").mockResolvedValue(suggested);
    show({ context: { ...context, source_details: { tradition: "Geluk" } } });
    await user.click(screen.getByRole("button", { name: "Help me choose" }));
    expect(screen.queryByRole("group", { name: "Where do these questions come from?" })).not.toBeInTheDocument();
    await screen.findByText(suggested.reply);
    expect(ask.mock.calls[0][0].suggest).toEqual({ goal: "best" });
    await user.click(screen.getByRole("button", { name: "Cheaper" }));
    await waitFor(() => expect(ask).toHaveBeenCalledTimes(2));
    expect(ask.mock.calls[1][0].suggest).toBeUndefined();
    expect(ask.mock.calls[1][0].messages.at(-1)).toEqual({ role: "user", text: "Cheaper" });
  });

  it("shows each suggestion with its reason and adds only the ticked models and judges", async () => {
    const user = userEvent.setup();
    vi.spyOn(contributionsApi, "modelAssistant").mockResolvedValue(suggested);
    const { onApply } = show();
    await toSuggestion(user);
    const log = await screen.findByRole("log");
    expect(await within(log).findByText("#1 in 2 evaluations with the same tradition and subject · 410 votes")).toBeInTheDocument();
    expect(within(log).getByText("The lowest price: a baseline to compare against")).toBeInTheDocument();
    expect(within(log).getByText(/^Built for /)).toBeInTheDocument();
    expect(within(log).getByRole("heading", { name: "AI judges" })).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "Include Cheap" }));
    await user.click(screen.getByRole("button", { name: "Add to my list" }));
    expect(onApply).toHaveBeenCalledWith({ models: ["test/alpha", "monlam/melong"], judges: ["judge/one"] });
    expect(screen.getByRole("status")).toHaveTextContent("Added 2 AIs to your list and 1 judges to part 4.");
  });

  it("never adds judges for human grading", async () => {
    const user = userEvent.setup();
    vi.spyOn(contributionsApi, "modelAssistant").mockResolvedValue(suggested);
    const { onApply } = show({ context: { ...context, methods: ["human"] } });
    expect(screen.queryByText(/judge/i)).not.toBeInTheDocument();
    await toSuggestion(user);
    await screen.findByRole("button", { name: "Add to my list" });
    expect(screen.queryByRole("heading", { name: "AI judges" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add to my list" }));
    expect(onApply).toHaveBeenCalledWith({ models: ["test/alpha", "monlam/melong", "test/cheap"], judges: [] });
  });

  it.each([
    [429, "You have used today's assistant messages. Choose models yourself below, or come back tomorrow."],
    [502, "The assistant is unavailable right now. Choose models yourself below."],
  ])("shows the server's %s message and can start over", async (status, detail) => {
    const user = userEvent.setup();
    vi.spyOn(contributionsApi, "modelAssistant").mockRejectedValue(new ArenaRequestError(status, detail));
    show();
    await toSuggestion(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    await user.click(screen.getByRole("button", { name: "Start over" }));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Help me choose" })).toBeInTheDocument();
  });

  it("offers a skill after adding, keeping the model's follow-ups, and walks through the choice", async () => {
    const user = userEvent.setup();
    const ask = vi.spyOn(contributionsApi, "modelAssistant").mockResolvedValue(suggested);
    const onSkill = vi.fn().mockReturnValue("3 AIs now use Tutor.");
    show({ context: { ...context, methods: ["human"] }, skills: [{ id: "tutor", name: "Tutor" }], onSkill });
    await toSuggestion(user);
    await user.click(await screen.findByRole("button", { name: "Add to my list" }));
    const answers = screen.getByRole("group", { name: "Quick answers" });
    expect(within(answers).getAllByRole("button").map(button => button.textContent))
      .toEqual(["Give them a skill", "Cheaper", "Why these?"]);
    await user.click(screen.getByRole("button", { name: "Give them a skill" }));
    await user.click(screen.getByRole("button", { name: "Tutor" }));
    await user.click(screen.getByRole("button", { name: "Every AI uses it" }));
    expect(onSkill).toHaveBeenCalledWith("tutor", false);
    expect(screen.getByRole("log")).toHaveTextContent("3 AIs now use Tutor. You can change the skill of any AI in your list.");
    expect(ask).toHaveBeenCalledOnce(); // the skill steps are the app's own
  });
});
