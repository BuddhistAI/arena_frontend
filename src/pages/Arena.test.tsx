import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import Arena from "./Arena";
import { battlesApi } from "../api/battles";
import { ArenaRequestError } from "../api/arenaRequest";
import i18n from "../i18n";
import type { Battle } from "../types/battle";
import type { ArenaChallenge } from "../types/arenaChallenge";

const challenge = (id: string, name: string, question_count: number, questions_done = 0): ArenaChallenge => ({
  id, name, question_count, questions_done, type: "question_answer", source_language: "bo", target_language: "bo",
  prompt: "", skill: null, description: null, status: "live", access: "open", can_battle: true,
  battle_count: 0, created_by: "owner", created_at: "2026-12-17T00:00:00Z", closed_at: null,
});

vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, currentUser: { id: "voter" } }) }));
vi.mock("../hooks/useArenaChallenges", () => ({
  useArenaChallenges: () => ({
    data: [challenge("seg", "Text segmentation", 0), challenge("abhi", "Abhidharma", 10, 4)],
    isLoading: false, isError: false,
  }),
}));
vi.mock("../hooks/usePlatform", () => ({
  usePlatformEvaluation: (id: string | null) => ({
    data: id ? { task: id === "arena:seg" ? "segmentation" : "question_answer" } : undefined,
  }),
}));

const battle = (id: string, arena_challenge_id: string, input_text: string): Battle => ({
  id, arena_challenge_id, input_text, question_id: null, question_number: null, source_text: null,
  status: "ready", output_a: "Answer one.", output_b: "Answer two.", output_translation: null,
  output_a_translated: null, output_b_translated: null, model_a: null, model_b: null, result: null,
  note: null, created_at: "2026-12-17T00:00:00Z", voted_at: null,
});
const QUESTION = "How are the eight chapters organized?";
const TEXT = "A text to segment";
const battles: Record<string, Battle> = {
  "abhi-battle": battle("abhi-battle", "abhi", QUESTION),
  "seg-battle": battle("seg-battle", "seg", TEXT),
};

let open: Battle | null;
const Where = () => {
  const { pathname, search } = useLocation();
  return <><output data-testid="path">{pathname}</output><output data-testid="search">{search}</output></>;
};
const visit = (search: string) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[`/arena${search}`]}>
    <Arena /><Where />
  </MemoryRouter></QueryClientProvider>);
};
const search = () => screen.getByTestId("search").textContent;
const path = () => screen.getByTestId("path").textContent;
const NOTICE = { name: "You have an unfinished question in another evaluation" };

beforeEach(async () => {
  await i18n.changeLanguage("en");
  Element.prototype.scrollIntoView = vi.fn();
  open = battles["abhi-battle"];
  vi.spyOn(battlesApi, "open").mockImplementation(async () => open);
  vi.spyOn(battlesApi, "get").mockImplementation(async (id) => battles[id]);
  vi.spyOn(battlesApi, "quota").mockResolvedValue({ limit: 10, used: 0, remaining: 10, resets_at: "2026-12-18T00:00:00Z", exempt: false });
  vi.spyOn(battlesApi, "skip").mockImplementation(async (id) => {
    open = null;
    return { ...battles[id], status: "skipped" };
  });
  vi.spyOn(battlesApi, "start").mockRejectedValue(new Error("Unexpected start"));
});

it("never shows another challenge's open battle, and says where it is", async () => {
  visit("?arena=seg");
  expect(await screen.findByRole("region", NOTICE)).toHaveTextContent("“Abhidharma”");
  expect(screen.getByRole("heading", { name: "Text segmentation" })).toBeVisible();
  expect(screen.queryByText(QUESTION)).not.toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(search()).toBe("?arena=seg");
});

it("goes to the open battle in its own challenge", async () => {
  visit("?arena=seg");
  await userEvent.click(await screen.findByRole("button", { name: "Go to that question" }));
  expect(await screen.findByText(QUESTION)).toBeVisible();
  expect(screen.getByRole("heading", { name: "Abhidharma" })).toBeVisible();
  expect(screen.queryByRole("region", NOTICE)).not.toBeInTheDocument();
  expect(search()).toBe("?arena=abhi&battle=abhi-battle");
});

it("frees the message box, worded for segmentation, once that battle is skipped", async () => {
  visit("?arena=seg");
  await userEvent.click(await screen.findByRole("button", { name: "Skip that question" }));
  expect(await screen.findByPlaceholderText("Type or paste a text to segment...")).toBeEnabled();
  expect(battlesApi.skip).toHaveBeenCalledWith("abhi-battle", undefined);
  expect(screen.getByText("Segmentation · Tibetan")).toBeVisible();
  expect(screen.queryByRole("region", NOTICE)).not.toBeInTheDocument();
});

it("drops another challenge's battle from the address", async () => {
  visit("?arena=seg&battle=abhi-battle");
  expect(await screen.findByRole("region", NOTICE)).toBeVisible();
  await waitFor(() => expect(search()).toBe("?arena=seg"));
  expect(screen.queryByText(QUESTION)).not.toBeInTheDocument();
});

it("shows the notice, not the battle, when a start is refused for it", async () => {
  open = null;
  visit("?arena=seg");
  const box = await screen.findByPlaceholderText("Type or paste a text to segment...");
  vi.mocked(battlesApi.start).mockImplementation(async () => {
    open = battles["abhi-battle"]; // started meanwhile in another tab
    throw new ArenaRequestError(409, "Vote on your Open Battle", { battle_id: "abhi-battle" });
  });
  await userEvent.type(box, "text{Enter}");
  expect(await screen.findByRole("region", NOTICE)).toBeVisible();
  expect(screen.queryByText(QUESTION)).not.toBeInTheDocument();
  expect(search()).toBe("?arena=seg");
});

it("still resumes the challenge's own open battle", async () => {
  open = battles["seg-battle"];
  visit("?arena=seg");
  expect(await screen.findByText(TEXT)).toBeVisible();
  expect(screen.getByRole("heading", { name: "Which segmentation is better?" })).toBeVisible();
  expect(search()).toBe("?arena=seg&battle=seg-battle");
});

it("sends /arena on its own to Grade responses", async () => {
  visit("");
  await waitFor(() => expect(path()).toBe("/evaluate"));
  expect(screen.queryByRole("heading", { name: "My evaluations" })).not.toBeInTheDocument();
});

it("sends an evaluation the user may not vote in to Grade responses", async () => {
  visit("?arena=unknown");
  await waitFor(() => expect(path()).toBe("/evaluate"));
});

it("closes the evaluation back to Grade responses", async () => {
  open = null;
  visit("?arena=seg");
  await userEvent.click(await screen.findByRole("button", { name: "Close and go back to Grade responses" }));
  await waitFor(() => expect(path()).toBe("/evaluate"));
});

it("shows the evaluator how many of the preset questions they have done", async () => {
  open = null;
  visit("?arena=abhi");
  const progress = await screen.findByRole("progressbar", { name: "4 of 10 done" });
  expect(progress).toHaveAttribute("aria-valuenow", "4");
});

it("shows no progress for a challenge without preset questions", async () => {
  open = null;
  visit("?arena=seg");
  await screen.findByRole("heading", { name: "Text segmentation" });
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
});

it("opens the next preset question at once from a Start link, and drops the flag", async () => {
  open = null;
  vi.mocked(battlesApi.start).mockImplementation(async () => {
    open = battles["abhi-battle"];
    return { id: "abhi-battle", status: "generating" };
  });
  visit("?arena=abhi&start=1");
  expect(await screen.findByText(QUESTION)).toBeVisible();
  expect(battlesApi.start).toHaveBeenCalledTimes(1);
  expect(battlesApi.start).toHaveBeenCalledWith({ arena_challenge_id: "abhi" });
  await waitFor(() => expect(search()).toBe("?arena=abhi&battle=abhi-battle"));
});

it("offers one big button on an empty page with preset questions", async () => {
  open = null;
  vi.mocked(battlesApi.start).mockImplementation(async () => {
    open = battles["abhi-battle"];
    return { id: "abhi-battle", status: "generating" };
  });
  visit("?arena=abhi");
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Go to the next question" }));
  expect(await screen.findByText(QUESTION)).toBeVisible();
  expect(battlesApi.start).toHaveBeenCalledTimes(1);
});
