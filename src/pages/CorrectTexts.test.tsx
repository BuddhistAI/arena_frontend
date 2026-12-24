import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ArenaRequestError } from "../api/arenaRequest";
import { papersApi } from "../api/papers";
import type { PaperTextItem, PaperTexts, TextStatus } from "../types/papers";
import CorrectTexts from "./CorrectTexts";

vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, isLoading: false, currentUser: { id: "me" } }) }));

const entry = (file: string, status: TextStatus, check: PaperTexts["files"][number]["check"] = null) => ({ file, set: "test" as const, status, check, saved: false });
const TEXTS: PaperTexts = { role: "owner", name: "Teachings", kind: "recordings", language: "en", rules: "Numbers as words",
  files: [entry("a.wav", "done"), entry("b.wav", "open"), entry("c.wav", "open")], to_publish: 1, checkers: [] };
const ITEM: PaperTextItem = { file: "b.wav", set: "test", status: "open", text: "draft one", revision: 0, draft: "A", check: null,
  drafts: [{ label: "A", text: "draft one" }, { label: "B", text: "draft two" }] };

const show = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={["/tests/paper/p/correct"]}><Routes><Route path="/tests/paper/:id/correct" element={<CorrectTexts />} /></Routes></MemoryRouter>
  </QueryClientProvider>,
);
const field = () => screen.findByRole("textbox", { name: "The text" });

beforeEach(() => {
  vi.restoreAllMocks();
  URL.createObjectURL = vi.fn(() => "blob:clip");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(papersApi, "texts").mockResolvedValue(TEXTS);
  vi.spyOn(papersApi, "text").mockImplementation(async (_, file) => ({ ...ITEM, file }));
  vi.spyOn(papersApi, "media").mockResolvedValue(new Blob(["x"]));
});

describe("Correct the texts", () => {
  it("opens the first unfinished file with its draft, and Finished goes to the next", async () => {
    const user = userEvent.setup();
    const save = vi.spyOn(papersApi, "saveText").mockResolvedValue({ revision: 1, status: "done" });
    show();
    expect(await field()).toHaveValue("draft one");
    expect(await screen.findByLabelText("Recording b.wav")).toHaveAttribute("src", "blob:clip");
    expect(screen.getByText("Numbers as words")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Finished" }));
    expect(save).toHaveBeenCalledWith("p", { file: "b.wav", text: "draft one", draft: "A", status: "done", revision: 0 });
    expect(await screen.findByRole("heading", { name: "c.wav" })).toBeVisible();
  });

  it("saves while typing, one save after the other", async () => {
    const save = vi.spyOn(papersApi, "saveText").mockResolvedValueOnce({ revision: 1, status: "started" }).mockResolvedValue({ revision: 2, status: "started" });
    show();
    fireEvent.change(await field(), { target: { value: "half" } });
    expect(screen.getByText("Not saved yet")).toBeVisible();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(await screen.findByText("Saved")).toBeVisible();
    fireEvent.change(await field(), { target: { value: "whole" } });
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2), { timeout: 3000 });
    expect(save.mock.calls.map(([, body]) => [body.text, body.status, body.revision])).toEqual([["half", "started", 0], ["whole", "started", 1]]);
  });

  it("saves before it goes to another file, and stays when that fails", async () => {
    const user = userEvent.setup();
    const save = vi.spyOn(papersApi, "saveText").mockRejectedValueOnce(new ArenaRequestError(500, "Down")).mockResolvedValue({ revision: 1, status: "started" });
    show();
    fireEvent.change(await field(), { target: { value: "mine" } });
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Down")).toBeVisible();
    expect(await field()).toHaveValue("mine");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByRole("heading", { name: "c.wav" })).toBeVisible();
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("asks before another draft replaces the person's work", async () => {
    const user = userEvent.setup();
    vi.spyOn(papersApi, "saveText").mockResolvedValue({ revision: 1, status: "started" });
    show();
    await user.selectOptions(await screen.findByRole("combobox", { name: "Begin with" }), "Draft B");
    expect(await field()).toHaveValue("draft two");
    await user.type(await field(), "!");
    await user.selectOptions(screen.getByRole("combobox", { name: "Begin with" }), "No draft");
    expect(await field()).toHaveValue("draft two!");
    await user.click(screen.getByRole("button", { name: "Yes, replace them" }));
    expect(await field()).toHaveValue("");
    expect(screen.getByRole("button", { name: "Finished" })).toBeDisabled();
  });

  it("never overwrites a newer text of another page", async () => {
    const user = userEvent.setup();
    const save = vi.spyOn(papersApi, "saveText").mockRejectedValue(new ArenaRequestError(409, "Changed on another page"));
    show();
    await user.click(await screen.findByRole("button", { name: "Finished" }));
    expect(await screen.findByText("Changed on another page")).toBeVisible();
    vi.mocked(papersApi.text).mockResolvedValue({ ...ITEM, text: "newer", revision: 5, status: "started" });
    await user.click(screen.getByRole("button", { name: "Load again" }));
    await waitFor(async () => expect(await field()).toHaveValue("newer"));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("shows both texts when two people differ", async () => {
    const user = userEvent.setup();
    const save = vi.spyOn(papersApi, "saveText").mockResolvedValue({ revision: 3, status: "done" });
    vi.mocked(papersApi.texts).mockResolvedValue({ ...TEXTS, files: [entry("a.wav", "done", "differs")] });
    vi.mocked(papersApi.text).mockResolvedValue({ ...ITEM, file: "a.wav", status: "done", text: "mine", revision: 2, check: { status: "differs", text: "theirs", by: "Pema" } });
    show();
    expect(await screen.findByText("Pema wrote:")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Take this text" }));
    await user.click(screen.getByRole("button", { name: "Finished" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith("p", expect.objectContaining({ text: "theirs", status: "done", revision: 2 })));
    expect(await screen.findByText("All files are finished.")).toBeVisible();
  });

  it("lets a second person check without seeing drafts", async () => {
    const user = userEvent.setup();
    const check = vi.spyOn(papersApi, "checkText").mockResolvedValue(TEXTS);
    vi.mocked(papersApi.texts).mockResolvedValue({ ...TEXTS, role: "checker", files: [entry("a.wav", "done")] });
    vi.mocked(papersApi.text).mockResolvedValue({ ...ITEM, file: "a.wav", status: "done", text: "theirs", revision: 1, draft: null, drafts: [] });
    show();
    expect(await screen.findByRole("button", { name: "This is right" })).toBeEnabled();
    expect(screen.queryByRole("combobox")).toBeNull();
    await user.type(await field(), "!");
    await user.click(screen.getByRole("button", { name: "Send my text" }));
    expect(check).toHaveBeenCalledWith("p", { file: "a.wav", text: "theirs!", status: "done", revision: 1 });
    expect(await screen.findAllByText("Thank you. Your check is saved.")).not.toHaveLength(0);
  });
});
