import "../i18n";
import i18n from "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import Improve from "./Improve";
import Landing from "./Landing";
import { gapsApi, type GapList, type PublicGap } from "../api/gaps";
import { contributionsApi } from "../api/contributions";
import { platformApi } from "../api/platform";
import { evaluationFixture, leaderboardFixture, optionsFixture } from "../test/platformFixtures";

const auth = vi.hoisted(() => ({ isAuthenticated: false, isLoading: false, currentUser: null, getToken: vi.fn().mockResolvedValue(null), login: vi.fn(), logout: vi.fn(), error: null }));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => auth }));
vi.mock("../hooks/useMyAssignments", () => ({ useMyAssignments: () => ({ known: false, isAdmin: false, assignments: [], toGrade: [], email: null }) }));
vi.mock("../hooks/useUsers", () => ({ useCurrentUser: () => ({ data: undefined, isLoading: false }) }));

function page(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter>{children}</MemoryRouter></QueryClientProvider>);
}

const gap = (changes: Partial<PublicGap> = {}): PublicGap => ({
  reference: "GAP-ABCDEFGH", title: "AI confuses Lamdre with Lamrim", description: "Most AIs explain the Lamrim instead.",
  task: "knowledge", language: "English", tradition: "Sakya", status: "confirmed", filled_by: null, links: [], note: null,
  test_id: null, retest_id: null, source: "reports", report_count: null, translations: {}, updated_at: "2026-12-24T09:00:00", ...changes,
});
const list = (items: PublicGap[]): GapList => ({
  items, total: items.length,
  counts: { retested: items.filter((i) => i.status === "retested").length, writing: items.filter((i) => i.status === "writing").length, confirmed: items.filter((i) => i.status === "confirmed").length },
});

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network call in test")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
  vi.spyOn(platformApi, "discovery").mockResolvedValue({ items: [evaluationFixture], total: 1 });
  vi.spyOn(platformApi, "evaluations").mockResolvedValue({ items: [evaluationFixture], total: 1 });
  vi.spyOn(platformApi, "leaderboard").mockResolvedValue(leaderboardFixture);
  vi.spyOn(platformApi, "samples").mockResolvedValue({ items: [], case_count: 0 });
  vi.spyOn(platformApi, "discoveryTasks").mockResolvedValue({ items: [] });
  vi.spyOn(contributionsApi, "support").mockResolvedValue({ donation_url: null, supporters: [], partners: [] } as never);
});
afterEach(() => void i18n.changeLanguage("en"));

describe("Improve AI page", () => {
  it("says so when no gap is confirmed, and offers the report form", async () => {
    vi.spyOn(gapsApi, "list").mockResolvedValue(list([]));
    page(<Improve />);
    expect(await screen.findByText("No gaps are confirmed yet.")).toBeVisible();
    expect(screen.getAllByRole("link", { name: "Report an AI mistake" })[0]).toHaveAttribute("href", "/report");
    expect(screen.queryByTestId("gap-card")).not.toBeInTheDocument();
  });

  it("shows the three steps, and a link to choose a gap only when one is open", async () => {
    const listed = vi.spyOn(gapsApi, "list").mockResolvedValue(list([gap({ status: "retested" })]));
    const { unmount } = page(<Improve />);
    expect(screen.getByRole("heading", { level: 1, name: "To improve AI, measure it first." })).toBeVisible();
    expect((await screen.findAllByRole("heading", { level: 2 })).map((h) => h.textContent)).toEqual(["1. Find the gaps", "2. Fill the gaps", "3. Measure again", "Gaps"]);
    expect(screen.getByRole("link", { name: "Help test AIs" })).toHaveAttribute("href", "/evaluations");
    await screen.findByTestId("gap-card");
    expect(screen.queryByRole("link", { name: "Choose a gap" })).not.toBeInTheDocument();
    unmount();
    listed.mockResolvedValue(list([gap()]));
    page(<Improve />);
    expect(await screen.findByRole("link", { name: "Choose a gap" })).toHaveAttribute("href", expect.stringMatching(/#gaps-confirmed$/));
  });

  it("groups the gaps, tested again first, and keeps details behind one click", async () => {
    vi.spyOn(gapsApi, "list").mockResolvedValue(list([
      gap({ reference: "GAP-RETESTED", title: "Tested", status: "retested", test_id: "t1", retest_id: "t1", source: "test", note: "Most AIs now name the Lamdre." }),
      gap({ reference: "GAP-WRITING2", title: "Writing", status: "writing", filled_by: "Sakya scholars", links: [{ label: "Lamdre", url: "https://en.wikipedia.org/wiki/Lamdre" }] }),
      gap({ reference: "GAP-CONFIRM2", title: "Confirmed", report_count: 4 }),
    ]));
    page(<Improve />);
    expect((await screen.findAllByRole("heading", { level: 3 })).map((h) => h.textContent)).toEqual(["Tested again", "Being written", "Confirmed: help is welcome"]);
    const tested = within(screen.getAllByTestId("gap-card")[0]);
    expect(tested.getByRole("link", { name: "A test where most AIs failed" })).toHaveAttribute("href", "/leaderboards?evaluation=t1");
    expect(tested.getByText("We do not know for sure why the result changed.")).not.toBeVisible();
    expect(tested.queryByRole("button", { name: "I can help with this" })).not.toBeInTheDocument();
    const writing = within(screen.getAllByTestId("gap-card")[1]);
    await userEvent.click(writing.getByText("Details"));
    expect(writing.getByRole("link", { name: "Lamdre" })).toHaveAttribute("rel", "noopener nofollow ugc");
    expect(writing.getByText("(en.wikipedia.org)")).toBeVisible();
    expect(writing.getByRole("link", { name: "See which AI does best" })).toHaveAttribute("href", "/find?task=question_answer");
    expect(within(screen.getAllByTestId("gap-card")[2]).getByText("4 reports to the team")).toBeVisible();
  });

  it("takes an offer to help without an account and gives a reference", async () => {
    vi.spyOn(gapsApi, "list").mockResolvedValue(list([gap()]));
    const offer = vi.spyOn(gapsApi, "offer").mockResolvedValue({ reference: "O-ABCDEFGH", gap: "GAP-ABCDEFGH" });
    page(<Improve />);
    await userEvent.click(await screen.findByRole("button", { name: "I can help with this" }));
    await userEvent.type(screen.getByLabelText(/How can you help/), "I teach Lamdre.");
    await userEvent.type(screen.getByLabelText(/How can we reach you/), "me@example.org");
    await userEvent.click(screen.getByLabelText("The team may keep my message and contact for one year."));
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Reference: O-ABCDEFGH.")).toBeVisible();
    expect(offer).toHaveBeenCalledWith("GAP-ABCDEFGH", expect.objectContaining({ message: "I teach Lamdre.", contact: "me@example.org", keep_contact: true }), false);
  });

  it("shows a checked translation, else the English with a mark", async () => {
    vi.spyOn(gapsApi, "list").mockResolvedValue(list([
      gap({ reference: "GAP-ONE23456", translations: { "zh-Hans": { title: "AI 混淆道果与道次第", description: "大多数 AI 讲的是道次第。" } } }),
      gap({ reference: "GAP-TWO23456", title: "Only English" }),
    ]));
    await i18n.changeLanguage("zh-Hans");
    page(<Improve />);
    expect(await screen.findByText("AI 混淆道果与道次第")).toBeVisible();
    expect(screen.getByText("Only English")).toHaveAttribute("lang", "en");
  });
});

describe("Home: Improve AI together", () => {
  it("has three short steps, no separate report strip, and counts only from three gaps", async () => {
    vi.spyOn(gapsApi, "list").mockResolvedValue(list([gap(), gap({ reference: "GAP-2" }), gap({ reference: "GAP-3", status: "writing" })]));
    page(<Landing />);
    const band = within(screen.getByRole("region", { name: "Improve AI together" }));
    expect(band.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["1. Find the gaps", "2. Fill the gaps", "3. Measure again"]);
    expect(band.getByRole("link", { name: "Report an AI mistake" })).toHaveAttribute("href", "/report");
    expect(band.getByRole("link", { name: "See what AI gets wrong" })).toHaveAttribute("href", "/improve#gaps");
    expect(await band.findByText("Gaps: 1 Being written · 2 Confirmed")).toBeVisible();
    expect(screen.queryByText(/misleading answer or translation/)).not.toBeInTheDocument();
  });

  it("shows no counts with fewer than three gaps", async () => {
    const listed = vi.spyOn(gapsApi, "list").mockResolvedValue(list([gap()]));
    page(<Landing />);
    await vi.waitFor(() => expect(listed).toHaveBeenCalled());
    expect(screen.queryByText(/^Gaps:/)).not.toBeInTheDocument();
  });
});
