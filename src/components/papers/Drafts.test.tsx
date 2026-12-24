import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { papersApi } from "../../api/papers";
import { paperFixture } from "../../test/platformFixtures";
import type { DraftOptions, PaperDetail, PaperDrafts } from "../../types/papers";
import { Drafts } from "./Drafts";

vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, currentUser: { id: "test-user" } }) }));

const paper = { ...paperFixture({ id: "clips", kind: "recordings", owned: true, question_count: 24, practice_count: 4 }), questions: [], tests: [] } as PaperDetail;
const model = (id: string, first: boolean, practice: number, all: number) => ({ id, name: `AI ${id}`, first, most_usd: { practice, all } });
const OPTIONS: DraftOptions = {
  payer: "platform", max_models: 4, files: { practice: 4, all: 24 },
  models: [model("a", true, 0.01, 0.06), model("b", true, 0.02, 0.12), model("c", true, 0.013, 0.08), model("d", true, 0.01, 0.06), model("e", false, 0.01, 0.06)],
};
const NONE: PaperDrafts = { run: null, total: 0, ready: 0, failed: 0, again: 0, again_usd: 0, files: [] };
const run = (status: "queued" | "running" | "completed" | "cancelled") => ({ status, stopping: false, spent_usd: 0.02, budget_usd: 0.05, cost_complete: true });
const FAILED: PaperDrafts = {
  run: run("completed"), total: 2, ready: 1, failed: 1, again: 1, again_usd: 0.004,
  files: [{ file: "clip-01.mp3", set: "practice", drafts: [
    { label: "A", status: "done", text: "བཀྲ་ཤིས།", problem: null }, { label: "B", status: "failed", text: null, problem: "no_answer" }] }],
};

const show = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter><Drafts paper={paper} /></MemoryRouter>
  </QueryClientProvider>,
);

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(papersApi, "drafts").mockResolvedValue(NONE);
  vi.spyOn(papersApi, "draftOptions").mockResolvedValue(OPTIONS);
});

describe("Drafts by AIs", () => {
  it("shows the highest cost before the start, and starts with the practice files", async () => {
    const user = userEvent.setup();
    const start = vi.spyOn(papersApi, "startDrafts").mockResolvedValue({ ...NONE, run: run("queued") });
    show();
    await user.click(await screen.findByRole("button", { name: "Choose AIs" }));
    const form = within(await screen.findByRole("form", { name: "Write the drafts" }));
    expect(form.getByRole("radio", { name: "4 practice files (start here)" })).toBeChecked();
    expect(form.getAllByRole("checkbox", { checked: true })).toHaveLength(3);
    // $0.043, rounded up.
    expect(form.getByText("At most $0.05", { selector: "p" })).toBeVisible();
    expect(form.getByText("Files: 4 · AIs: 3 · Drafts: 12")).toBeVisible();
    expect(form.getByText(/companies of these AIs receive the recordings/)).toBeVisible();

    await user.click(form.getByRole("radio", { name: "All 24 files" }));
    await user.click(form.getByRole("checkbox", { name: /AI a/ }));
    expect(form.getByText("At most $0.20", { selector: "p" })).toBeVisible();
    await user.click(form.getByRole("button", { name: "Write the drafts" }));
    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
    expect(start.mock.calls[0]).toEqual(["clips", { request_id: expect.any(String), model_ids: ["b", "c"], files: "all", max_usd: expect.closeTo(0.2) }]);
  });

  it("lets nobody choose more AIs than allowed, or start without a key", async () => {
    const user = userEvent.setup();
    vi.spyOn(papersApi, "draftOptions").mockResolvedValue({ ...OPTIONS, payer: null });
    show();
    await user.click(await screen.findByRole("button", { name: "Choose AIs" }));
    const form = within(await screen.findByRole("form", { name: "Write the drafts" }));
    await user.click(form.getByRole("checkbox", { name: /AI d/ }));
    await user.click(form.getByRole("button", { name: "Show all 5 AIs" }));
    expect(form.getByRole("checkbox", { name: /AI e/ })).toBeDisabled();
    expect(form.getByRole("link", { name: "Add a key" })).toHaveAttribute("href", "/studio?action=wallet");
    expect(form.getByRole("button", { name: "Write the drafts" })).toBeDisabled();
  });

  it("sends the same request id again after a lost answer, and a new one for another choice", async () => {
    const user = userEvent.setup();
    const start = vi.spyOn(papersApi, "startDrafts").mockRejectedValue(new Error("connection lost"));
    show();
    await user.click(await screen.findByRole("button", { name: "Choose AIs" }));
    const button = await screen.findByRole("button", { name: "Write the drafts" });
    await user.click(button);
    expect(await screen.findByText("connection lost")).toBeVisible();
    await user.click(button);
    await waitFor(() => expect(start).toHaveBeenCalledTimes(2));
    await user.click(screen.getByRole("checkbox", { name: /AI a/ }));
    await user.click(button);
    await waitFor(() => expect(start).toHaveBeenCalledTimes(3));
    const ids = start.mock.calls.map(([, body]) => body.request_id);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[2]).not.toBe(ids[0]);
  });

  it("shows what failed and tries only that again", async () => {
    const user = userEvent.setup();
    vi.spyOn(papersApi, "drafts").mockResolvedValue(FAILED);
    const start = vi.spyOn(papersApi, "startDrafts").mockResolvedValue(FAILED);
    show();
    expect(await screen.findByText("1 of 2 drafts are ready")).toBeVisible();
    expect(screen.getByText("1 draft failed. The others are ready.")).toBeVisible();
    await user.click(screen.getByText("clip-01.mp3"));
    expect(screen.getByText("བཀྲ་ཤིས།")).toHaveAttribute("lang", "bo");
    expect(screen.getByText("This AI gave no text.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Try 1 draft again" }));
    await waitFor(() => expect(start.mock.calls[0][1]).toEqual({ request_id: expect.any(String), again: true, max_usd: 0.004 }));
  });

  it("can stop AIs at work", async () => {
    const user = userEvent.setup();
    vi.spyOn(papersApi, "drafts").mockResolvedValue({ ...FAILED, run: run("running") });
    const stop = vi.spyOn(papersApi, "stopDrafts").mockResolvedValue(FAILED);
    show();
    await user.click(await screen.findByRole("button", { name: "Stop" }));
    expect(stop).toHaveBeenCalledWith("clips");
    expect(screen.queryByRole("button", { name: /again/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "More drafts" })).not.toBeInTheDocument();
  });

  it("takes the texts of an AI that is not in the list", async () => {
    const user = userEvent.setup();
    const add = vi.spyOn(papersApi, "addDraftFile").mockResolvedValue(FAILED);
    show();
    await user.click(await screen.findByRole("button", { name: "Send in texts of another AI" }));
    await user.type(screen.getByLabelText("Name of the AI"), "Our AI");
    const file = new File(["file,text\nclip-01.mp3,ka"], "d.csv");
    await user.upload(screen.getByLabelText("The table"), file);
    await user.click(screen.getByRole("button", { name: "Send in" }));
    await waitFor(() => expect(add).toHaveBeenCalledWith("clips", "Our AI", file));
  });
});
