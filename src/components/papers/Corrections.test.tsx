import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { papersApi } from "../../api/papers";
import { paperFixture } from "../../test/platformFixtures";
import type { PaperDetail, PaperTexts } from "../../types/papers";
import { Corrections } from "./Corrections";

vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, currentUser: { id: "me" } }) }));

const paper = { ...paperFixture({ id: "clips", kind: "recordings", owned: true, question_count: 3 }), questions: [], tests: [], writing_rules: "" } as PaperDetail;
const file = (name: string, changes: Partial<PaperTexts["files"][number]> = {}) => ({ file: name, set: "test" as const, status: "open" as const, check: null, saved: false, ...changes });
const TEXTS: PaperTexts = { role: "owner", name: "Clips", kind: "recordings", language: "bo", rules: "", to_publish: 0, checkers: [], files: [file("a"), file("b"), file("c")] };
const show = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter><Corrections paper={paper} /></MemoryRouter>
  </QueryClientProvider>,
);

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(papersApi, "texts").mockResolvedValue(TEXTS);
  vi.spyOn(papersApi, "ranking").mockResolvedValue({ left: 2, files: 0, ais: [], not_compared: [] });
});

describe("Corrections", () => {
  it("asks for writing rules and shows the way to the work", async () => {
    const user = userEvent.setup();
    const change = vi.spyOn(papersApi, "change").mockResolvedValue(paper);
    show();
    expect(await screen.findByText("0 of 3 files are finished")).toBeVisible();
    expect(screen.getByRole("link", { name: "Correct the texts" })).toHaveAttribute("href", "/tests/paper/clips/correct");
    expect(screen.queryByText("Early ranking of the AIs")).toBeNull();
    expect(screen.getByText(/Agree on writing rules first/)).toBeVisible();
    await user.type(screen.getByRole("textbox", { name: "Writing rules" }), "Numbers as words");
    await user.click(screen.getByRole("button", { name: "Save the rules" }));
    expect(change).toHaveBeenCalledWith("clips", { writing_rules: "Numbers as words" });
  });

  it("puts finished texts into the paper only when asked, and names what must be settled", async () => {
    const user = userEvent.setup();
    vi.mocked(papersApi.texts).mockResolvedValue({ ...TEXTS, to_publish: 1, files: [file("a", { status: "done" }), file("b", { status: "done", check: "differs" }), file("c")] });
    const publish = vi.spyOn(papersApi, "publishTexts").mockResolvedValue(paper);
    show();
    expect(await screen.findByText("Two people differ on 1 text. Settle it first.")).toBeVisible();
    expect(await screen.findByText("Finish 2 more files to see which AI made the fewest mistakes.")).toBeVisible();
    expect(publish).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Use 1 text as correct text" }));
    expect(publish).toHaveBeenCalledWith("clips");
  });

  it("ranks the AIs and says when a difference can be chance", async () => {
    vi.mocked(papersApi.texts).mockResolvedValue({ ...TEXTS, files: [file("a", { status: "done", saved: true })] });
    vi.mocked(papersApi.ranking).mockResolvedValue({ left: 0, files: 10, not_compared: ["Third"], ais: [
      { name: "First", errors: 0.05, equal_to_first: false, mistakes: [{ wrote: "karma", correct: "Kagyu", count: 3 }] },
      { name: "Second", errors: 0.06, equal_to_first: true, mistakes: [] }] });
    show();
    expect(await screen.findByText("5% wrong characters")).toBeVisible();
    expect(screen.getByText("wrote “karma” for “Kagyu”, 3 times")).toBeVisible();
    expect(screen.getAllByText("Equal to the first: the difference can be chance.")).toHaveLength(1);
    expect(screen.getByText("Too few texts to compare: Third")).toBeVisible();
  });

  it("invites and removes a person who checks", async () => {
    const user = userEvent.setup();
    vi.mocked(papersApi.texts).mockResolvedValue({ ...TEXTS, checkers: [{ user_id: "auth0|p", username: "pema" }] });
    const add = vi.spyOn(papersApi, "addChecker").mockResolvedValue(TEXTS);
    const remove = vi.spyOn(papersApi, "removeChecker").mockResolvedValue(TEXTS);
    show();
    await user.click(await screen.findByRole("button", { name: "Remove pema" }));
    expect(remove).toHaveBeenCalledWith("clips", "auth0|p");
    await user.type(screen.getByRole("textbox", { name: "Username or email" }), "tashi");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(add).toHaveBeenCalledWith("clips", "tashi");
  });
});
